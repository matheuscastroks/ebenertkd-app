import { isConfirmedPresence } from "./attendance-rules";
import type { AttendanceRecord, Lesson } from "./types";

export function classAttendancePosition(
  studentId: string,
  activeStudentIds: ReadonlySet<string>,
  lessons: ReadonlyArray<Pick<Lesson, "$id" | "status" | "teacher_confirmed_at">>,
  records: Iterable<Pick<AttendanceRecord, "lesson_id" | "student_id" | "status" | "source">>,
) {
  const lessonsById = new Map(lessons.map(lesson => [lesson.$id, lesson]));
  const confirmedByStudent = new Map<string, Set<string>>();
  for (const record of records) {
    if (!activeStudentIds.has(record.student_id)) continue;
    const lesson = lessonsById.get(record.lesson_id);
    if (!lesson || !isConfirmedPresence(lesson, record)) continue;

    const confirmed = confirmedByStudent.get(record.student_id) ?? new Set<string>();
    confirmed.add(lesson.$id);
    confirmedByStudent.set(record.student_id, confirmed);
  }

  const presences = confirmedByStudent.get(studentId)?.size ?? 0;
  const counts = Array.from(confirmedByStudent.values(), confirmed => confirmed.size);
  return {
    presences,
    position: presences > 0 ? 1 + counts.filter(count => count > presences).length : null,
    rankedStudents: counts.length,
    tied: presences > 0 && counts.filter(count => count === presences).length > 1,
  };
}
