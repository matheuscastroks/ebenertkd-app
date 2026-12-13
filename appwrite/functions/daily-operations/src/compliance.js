import { Query } from "node-appwrite";
import { parqExpiryDay, parqReminderStage } from "./reminders.js";

const daysLeft = (date, validity, day) =>
  (Date.parse(parqExpiryDay(date, validity)) - Date.parse(day)) / 86400000;

function parqNotice(enrollment, submission, policy, day) {
  const stages = policy.parq_reminder_days;
  if (!stages.length) return;
  if (!submission) {
    return {
      dedupeKey: `parq:${enrollment.$id}:missing`,
      title: "PAR-Q por preencher",
      body: "Preencha e assine o questionário de saúde no portal."
    };
  }
  const left = daysLeft(submission.signed_at, policy.parq_validity_days, day);
  // Preserva as chaves antigas e recupera o aviso do vencimento se a rotina ficou indisponível.
  const stage = parqReminderStage(Math.max(left, 0), stages);
  if (!stage) return;
  return {
    dedupeKey: `parq:${submission.$id}:${stage}`,
    title: left < 0 ? "PAR-Q vencido" : left === 0 ? "O PAR-Q vence hoje" : `O PAR-Q vence em ${left} ${left === 1 ? "dia" : "dias"}`,
    body: "Renove o questionário de saúde no portal."
  };
}

function medicalNotice(enrollment, document, policy, day) {
  if (!document || document.status === "rejected") {
    const version = document ? `${document.$id}:${document.updated_at}` : enrollment.$id;
    return {
      dedupeKey: `medical:${version}:missing`,
      title: "Atestado médico pendente",
      body: "Envie um atestado médico atualizado pela ficha de matrícula."
    };
  }
  if (document.status !== "approved") return;
  const issued = document.updated_at || document.created_at;
  const left = daysLeft(issued, policy.medical_validity_days, day);
  if (left > policy.medical_expiring_window_days) return;
  return {
    dedupeKey: `medical:${document.$id}:${issued}:${left < 0 ? "expired" : "expiring"}`,
    title: left < 0 ? "Atestado médico vencido" : "O atestado médico vence em breve",
    body: "Envie um novo atestado pela ficha de matrícula."
  };
}

export function complianceNotices({ enrollments, submissions, documents, day, policy }) {
  const latest = new Map();
  for (const row of submissions) {
    if (row.signed_at && (!latest.has(row.student_id) || row.signed_at > latest.get(row.student_id).signed_at)) {
      latest.set(row.student_id, row);
    }
  }
  const certificates = new Map(documents.filter(row => row.document_type === "medical_certificate").map(row => [row.student_id, row]));
  const notices = [];
  for (const enrollment of enrollments) {
    if (enrollment.status !== "active") continue;
    const studentId = enrollment.student_id;
    const parq = parqNotice(enrollment, latest.get(studentId), policy, day);
    const medical = medicalNotice(enrollment, certificates.get(studentId), policy, day);
    if (parq) notices.push({ studentId, path: "parq", ...parq });
    if (medical) notices.push({ studentId, path: "matricula", ...medical });
  }
  return notices;
}

export async function remindCompliance({ tables, listAll, createNotification, eventId, enrollments, day, policy }) {
  if (!enrollments.some(row => row.status === "active")) return { parqReminders: 0, medicalReminders: 0 };
  const [submissions, documents] = await Promise.all([
    listAll(tables, "parq_submissions", [Query.select(["$id", "student_id", "signed_at"])]),
    listAll(tables, "student_documents", [Query.equal("document_type", ["medical_certificate"])])
  ]);
  const notices = complianceNotices({ enrollments, submissions, documents, policy, day });
  if (!notices.length) return { parqReminders: 0, medicalReminders: 0 };
  const [students, profiles, links] = await Promise.all([
    listAll(tables, "students", [Query.equal("status", ["active"]), Query.select(["$id", "profile_id", "status"])]),
    listAll(tables, "profiles", [Query.equal("status", ["active"]), Query.select(["$id", "role", "account_id", "status"])]),
    listAll(tables, "guardian_student_links", [Query.equal("status", ["active"])])
  ]);
  const studentsById = new Map(students.filter(row => row.status === "active").map(row => [row.$id, row.profile_id]));
  const active = new Map(profiles.filter(row => row.status === "active").map(row => [row.$id, row]));
  const guardians = new Map();
  for (const link of links) {
    const guardian = active.get(link.guardian_profile_id);
    if (link.status !== "active" || !guardian || guardian.role === "minor_student") continue;
    if (!guardians.has(link.student_profile_id)) guardians.set(link.student_profile_id, []);
    guardians.get(link.student_profile_id).push(guardian);
  }
  const pending = new Map();
  for (const { studentId, path, ...notice } of notices) {
    const profile = active.get(studentsById.get(studentId));
    if (!profile) continue;
    const minor = profile.role === "minor_student";
    const recipients = minor ? guardians.get(profile.$id) ?? [] : [profile];
    const base = minor ? `/responsavel/dependentes/${encodeURIComponent(profile.$id)}` : "/aluno";
    for (const recipient of recipients) {
      const recipientId = eventId(`${eventId(`notification:${notice.dedupeKey}`)}:${recipient.$id}`);
      pending.set(recipientId, { ...notice, actionUrl: `${base}/${path}`, recipients: [recipient] });
    }
  }
  // Pendências persistentes não devem disparar push de novo nem inflar os contadores.
  const ids = [...pending.keys()];
  for (let offset = 0; offset < ids.length; offset += 100) {
    const sent = await listAll(tables, "notification_recipients", [Query.equal("$id", ids.slice(offset, offset + 100))]);
    for (const row of sent) pending.delete(row.$id);
  }
  let medicalReminders = 0;
  let parqReminders = 0;
  for (const notice of pending.values()) {
    await createNotification(tables, notice);
    if (notice.dedupeKey.startsWith("parq:")) parqReminders += 1;
    else medicalReminders += 1;
  }
  return { parqReminders, medicalReminders };
}
