import "server-only";

import { Query } from "node-appwrite";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { listAllRows } from "@/lib/appwrite/all-rows";
import { saoPauloToday } from "@/lib/dates";
import type { Student } from "@/features/students/types";
import { classAttendancePosition } from "./class-ranking-rules";
import type { AttendanceRecord, ClassEnrollment, Lesson } from "./types";

/** Recebe o aluno já resolvido pelo controle de acesso do portal e retorna apenas a posição dele. */
export async function getOwnClassAttendanceRanking(student: Pick<Student, "$id" | "training_class_id">, today = saoPauloToday()) {
  if (!student.training_class_id) return null;

  const period = today.slice(0, 7);
  const [members, lessons] = await Promise.all([
    listAllRows<ClassEnrollment>(APPWRITE_IDS.tables.classEnrollments, [
      Query.equal("training_class_id", [student.training_class_id]),
      Query.equal("status", ["active"]),
      Query.select(["$id", "student_id"]),
    ]),
    listAllRows<Lesson>(APPWRITE_IDS.tables.lessons, [
      Query.equal("training_class_id", [student.training_class_id]),
      Query.greaterThanEqual("lesson_date", `${period}-01T00:00:00.000Z`),
      Query.lessThanEqual("lesson_date", `${today}T23:59:59.999Z`),
      Query.equal("status", ["completed"]),
      Query.select(["$id", "status", "teacher_confirmed_at"]),
    ]),
  ]);
  const activeStudentIds = new Set(members.map(member => member.student_id));
  if (!activeStudentIds.has(student.$id)) return null;

  // Appwrite recebe lotes de identificadores pequenos mesmo em turmas com muitos horários.
  const records: AttendanceRecord[] = [];
  for (let index = 0; index < lessons.length; index += 50) {
    const lessonIds = lessons.slice(index, index + 50).map(lesson => lesson.$id);
    records.push(...await listAllRows<AttendanceRecord>(APPWRITE_IDS.tables.attendanceRecords, [
      Query.equal("lesson_id", lessonIds),
      Query.equal("status", ["present"]),
      Query.select(["$id", "lesson_id", "student_id", "status", "source"]),
    ]));
  }

  return { period, ...classAttendancePosition(student.$id, activeStudentIds, lessons, records) };
}
