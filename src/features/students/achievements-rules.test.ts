import { describe, expect, it } from "vitest";
import { buildStudentConsistencyReport, trainingSpiritPoints } from "@/features/students/achievements-rules";

it("conta presença confirmada uma vez e dá um bônus por semana com três treinos", () => {
  const entry = (id: string, date: string, confirmation: string | null, source: "admin" | "check_in" = "check_in") => ({
    lesson: { $id: id, lesson_type: "regular" as const, lesson_date: date, status: "completed" as const, teacher_confirmed_at: confirmation },
    record: { status: "present" as const, source },
  });
  const confirmed = entry("a", "2026-11-23", "2026-11-23");
  expect(trainingSpiritPoints([
    confirmed, confirmed,
    entry("b", "2026-11-24", null, "admin"),
    entry("c", "2026-11-25", "2026-11-25"),
    entry("d", "2026-11-26", null),
    entry("e", "2026-11-30", "2026-11-30")
  ])).toEqual({ attendance: 40, streak: 20 });
});

describe("achievements-rules", () => {
  it("calcula sequência semanal sem punir falta abonada (excused) e desbloqueia conquistas", () => {
    const report = buildStudentConsistencyReport({
      entries: [
        { lessonDate: "2026-11-16", status: "present" }, // semana atual
        { lessonDate: "2026-11-10", status: "excused" }, // semana -1 (abonada mantém sequência)
        { lessonDate: "2026-11-03", status: "present" }, // semana -2
        { lessonDate: "2026-10-27", status: "present" }, // semana -3
        { lessonDate: "2026-10-20", status: "present" }, // semana -4
        { lessonDate: "2026-10-15", status: "present" },
        { lessonDate: "2026-10-08", status: "present" },
        { lessonDate: "2026-10-01", status: "present" },
      ],
      beltHistory: [],
      startedAt: "2025-10-01T12:00:00Z",
      referenceDate: "2026-11-18",
    });

    expect(report.totalPresences).toBe(7);
    expect(report.currentWeekStreak).toBe(8);
    expect(report.bestWeekStreak).toBe(8);
    expect(report.perfectMonthsCount).toBe(1); // outubro: 5 presenças, 0 faltas
    expect(report.badges.find((b) => b.id === "streak-4w")?.unlocked).toBe(true);
    expect(report.badges.find((b) => b.id === "perfect-month")?.unlocked).toBe(true);
    expect(report.badges.find((b) => b.id === "one-year")?.unlocked).toBe(true);
    expect(report.badges.find((b) => b.id === "lessons-25")?.unlocked).toBe(false);
    expect(report.heatmapWeeks).toHaveLength(20);
    expect(report.heatmapWeeks[0]).toHaveLength(7);
  });

  it("retorna zeros limpos quando aluno ainda não possui presenças", () => {
    const report = buildStudentConsistencyReport({
      entries: [],
      beltHistory: [],
      referenceDate: "2026-11-18",
    });
    expect(report.totalPresences).toBe(0);
    expect(report.currentWeekStreak).toBe(0);
    expect(report.unlockedCount).toBe(0);
  });
});
