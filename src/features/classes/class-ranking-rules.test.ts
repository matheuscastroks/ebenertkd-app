import { describe, expect, it } from "vitest";
import { classAttendancePosition } from "./class-ranking-rules";
import type { Lesson, AttendanceRecord } from "./types";

const lessons = [
  { $id: "confirmed", status: "completed", teacher_confirmed_at: "2026-12-01" },
  { $id: "legacy", status: "completed" },
  { $id: "open", status: "open" },
  { $id: "cancelled", status: "cancelled" },
] satisfies Array<Pick<Lesson, "$id" | "status" | "teacher_confirmed_at">>;

function record(student_id: string, lesson_id: string, source: AttendanceRecord["source"] = "check_in", status: AttendanceRecord["status"] = "present") {
  return { student_id, lesson_id, status, source };
}

describe("ranking da turma por presença", () => {
  const members = new Set(["ana", "bia", "caio", "davi"]);
  const records = [
    record("ana", "confirmed"), record("ana", "legacy", "admin"),
    record("bia", "confirmed"), record("bia", "confirmed"), record("bia", "legacy"),
    record("caio", "confirmed"), record("caio", "open", "admin"), record("caio", "cancelled", "admin"),
    record("davi", "confirmed", "justification", "excused"), record("fora-da-turma", "confirmed"),
  ];

  it("conta uma presença por aula confirmada e mantém empates na mesma posição", () => {
    expect(classAttendancePosition("ana", members, lessons, records)).toEqual({ position: 1, presences: 2, rankedStudents: 3, tied: false });
    for (const student of ["bia", "caio"]) {
      expect(classAttendancePosition(student, members, lessons, records)).toEqual({ position: 2, presences: 1, rankedStudents: 3, tied: true });
    }
  });

  it("mantém alunos sem presença ou fora da turma sem posição", () => {
    for (const student of ["davi", "fora-da-turma"]) {
      expect(classAttendancePosition(student, members, lessons, records)).toEqual({ position: null, presences: 0, rankedStudents: 3, tied: false });
    }
  });
});
