import { Query } from "node-appwrite";
import { saoPauloDay } from "./attendance-consolidation.js";

const daysSince = (today, date) => (Date.parse(today) - Date.parse(date.slice(0, 10))) / 86400000;

// A Function é publicada separadamente. Os critérios acompanham evaluateStudentRetention.
export function retentionStage(entries, start, today, policy) {
  const sorted = entries.filter(({ day }) => day <= today && day >= start).sort((a, b) => b.day.localeCompare(a.day));
  // Evita convidar quem já voltou, teve falta abonada ou não teve aula.
  if (sorted[0]?.status !== "absent") return null;
  const lastPresence = sorted.find(({ status }) => status === "present")?.day;
  const streak = sorted.findIndex(({ status }) => status !== "absent");
  const consecutive = streak < 0 ? sorted.length : streak;
  const measured = sorted.filter(({ day, status }) => status !== "excused" && daysSince(today, day) <= policy.window_days);
  const rate = measured.length ? Math.round(100 * measured.filter(({ status }) => status === "present").length / measured.length) : 100;
  for (const level of ["critical", "warning"]) {
    const since = lastPresence ?? (level === "critical" ? start : null);
    if (consecutive >= policy[`${level}_consecutive_absences`] ||
      (since && daysSince(today, since) >= policy[`${level}_days_without_presence`]) ||
      (measured.length >= policy[`${level}_min_lessons`] && rate < policy[`${level}_rate_pct`])) {
      return { level, episode: lastPresence ?? start };
    }
  }
  return null;
}

export async function remindAttendance({ tables, listAll, createNotification, enrollments, today, policy }) {
  const active = enrollments.filter((row) => row.status === "active");
  if (!active.length) return 0;
  const [lessons, records, students, profiles, links, history] = await Promise.all([
    listAll(tables, "lessons", [Query.equal("status", ["completed"]), Query.select(["$id", "lesson_date", "status"])]),
    listAll(tables, "attendance_records", [Query.select(["lesson_id", "enrollment_id", "status"])]),
    listAll(tables, "students", [Query.equal("status", ["active"]), Query.select(["$id", "profile_id", "status"])]),
    listAll(tables, "profiles", [Query.equal("status", ["active"]), Query.select(["$id", "account_id", "role", "status"])]),
    listAll(tables, "guardian_student_links", [Query.equal("status", ["active"])]),
    listAll(tables, "notifications", [Query.startsWith("dedupe_key", "retention:"), Query.select(["dedupe_key", "created_at"])])
  ]);
  const dates = new Map(lessons.filter((row) => row.status === "completed").map((row) => [row.$id, row.lesson_date.slice(0, 10)]));
  const attendance = new Map();
  for (const record of records) {
    const day = dates.get(record.lesson_id);
    if (!day) continue;
    const entries = attendance.get(record.enrollment_id) ?? [];
    entries.push({ day, status: record.status });
    attendance.set(record.enrollment_id, entries);
  }
  const byId = (rows) => new Map(rows.filter((row) => row.status === "active").map((row) => [row.$id, row]));
  const studentById = byId(students);
  const profileById = byId(profiles);
  const sent = new Set(history.map((row) => row.dedupe_key));
  const recent = new Map();
  for (const row of history) {
    if (!row.dedupe_key?.startsWith("retention:")) continue;
    const day = saoPauloDay(new Date(row.created_at));
    const studentId = row.dedupe_key.split(":")[1];
    if (daysSince(today, day) < 7 && (!recent.has(studentId) || day > recent.get(studentId).day)) {
      recent.set(studentId, { day, key: row.dedupe_key });
    }
  }
  let count = 0;
  for (const enrollment of active) {
    const student = studentById.get(enrollment.student_id);
    const profile = profileById.get(student?.profile_id);
    if (!profile) continue;
    const start = (enrollment.contract_start ?? enrollment.created_at).slice(0, 10);
    const stage = retentionStage(attendance.get(enrollment.$id) ?? [], start, today, policy);
    if (!stage) continue;
    const prefix = `retention:${student.$id}:${stage.episode}:`;
    // Completa primeiro a família de um aviso interrompido, mesmo em outro dia.
    const pendingFamily = profile.role === "minor_student"
      ? history.find((row) => row.dedupe_key.startsWith(prefix) && row.dedupe_key.endsWith(":student") &&
          !sent.has(row.dedupe_key.replace(/:student$/, ":family")))
      : undefined;
    const key = pendingFamily ? pendingFamily.dedupe_key.replace(/:student$/, "") : prefix + stage.level;
    const critical = key.endsWith(":critical");
    const previous = recent.get(student.$id);
    // Uma repetição no mesmo dia pode completar a entrega interrompida à família.
    const retry = Boolean(pendingFamily) || (previous?.day === today && previous.key.startsWith(key + ":"));
    if (!retry && (previous || sent.has(prefix + "critical:student") || sent.has(key + ":student"))) continue;
    await createNotification(tables, {
      dedupeKey: key + ":student", recipients: [profile], kind: "announcement",
      title: critical ? "Vamos retomar os treinos?" : "Sentimos sua falta no dojang!",
      body: critical ? "Se algo está dificultando a volta aos treinos, fale com a equipe. Podemos ajudar a organizar o retorno." :
        "Que tal voltar na próxima aula? A equipe está esperando por você.",
      actionUrl: "/aluno/frequencia"
    });
    if (profile.role === "minor_student") {
      const guardians = new Set();
      for (const link of links) {
        if (link.student_profile_id !== profile.$id || link.status !== "active") continue;
        const guardian = profileById.get(link.guardian_profile_id);
        if (guardian && guardian.role !== "minor_student") guardians.add(guardian);
      }
      if (guardians.size) await createNotification(tables, {
        dedupeKey: key + ":family", recipients: [...guardians], kind: "announcement",
        title: critical ? "Podemos ajudar na volta aos treinos?" : "Vamos combinar o próximo treino?",
        body: critical ? "Se a rotina mudou, fale com a equipe para planejar o retorno do seu dependente." :
          "Seu dependente faltou aos últimos treinos. Que tal conferir a frequência e combinar a próxima aula?",
        actionUrl: `/responsavel/dependentes/${encodeURIComponent(profile.$id)}/frequencia`
      });
    }
    recent.set(student.$id, { day: today, key });
    if (!retry) count++;
  }
  return count;
}
