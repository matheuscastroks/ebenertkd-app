import "server-only";

import { createHash } from "node:crypto";
import { Query } from "node-appwrite";
import type { Profile } from "@/features/auth/types";
import { writeAuditEvent } from "@/features/auth/service";
import { assertCompleteAttendance, attendanceRate, requiresCorrectionReason, type AttendanceStatus } from "@/features/classes/attendance-rules";
import { attendanceBatchSchema } from "@/features/classes/schemas";
import type { AttendanceRecord, ClassEnrollment, Lesson } from "@/features/classes/types";
import type { Student, StudentDocument } from "@/features/students/types";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";
import { invalidateTags } from "@/lib/cache/invalidate";
import { CACHE_TAGS } from "@/lib/cache/tags";

export const attendanceId = (lessonId: string, classEnrollmentId: string) => createHash("sha256").update(`${lessonId}:${classEnrollmentId}`).digest("hex").slice(0, 36);

export async function getAttendanceSheet(lessonId: string) {
  const { tables, config } = createAppwriteAdminClient();
  const lesson = await tables.getRow<Lesson>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.lessons, rowId: lessonId });
  const [links, attendance] = await Promise.all([
    tables.listRows<ClassEnrollment>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.classEnrollments, queries: [Query.equal("training_class_id", [lesson.training_class_id]), Query.limit(500)] }),
    tables.listRows<AttendanceRecord>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.attendanceRecords, queries: [Query.equal("lesson_id", [lesson.$id]), Query.limit(500)] })
  ]);
  const lessonTime = new Date(lesson.lesson_date).getTime();
  const eligible = links.rows.filter((link) => new Date(link.started_at).getTime() <= lessonTime && (!link.ended_at || new Date(link.ended_at).getTime() >= lessonTime));
  const students = eligible.length === 0 ? [] : (await tables.listRows<Student>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.students, queries: [Query.equal("$id", eligible.map((link) => link.student_id)), Query.orderAsc("full_name"), Query.limit(500)] })).rows;
  const photos = students.length === 0 ? [] : (await tables.listRows<StudentDocument>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.studentDocuments, queries: [Query.equal("student_id", students.map((student) => student.$id)), Query.equal("document_type", ["profile_photo"]), Query.limit(500)] })).rows;
  const studentById = new Map(students.map((student) => [student.$id, student]));
  const photoByStudent = new Map(photos.filter((photo) => photo.status !== "rejected").map((photo) => [photo.student_id, photo.$id]));
  const attendanceByLink = new Map(attendance.rows.map((record) => [record.class_enrollment_id, record]));
  return {
    lesson,
    rows: eligible.map((link) => ({ classEnrollment: link, student: studentById.get(link.student_id), attendance: attendanceByLink.get(link.$id), photoDocumentId: photoByStudent.get(link.student_id) })).filter((row) => row.student !== undefined)
  };
}

export async function getClassAttendanceSummary(classId: string, month: string) {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("invalid_attendance_month");
  const { tables, config } = createAppwriteAdminClient();
  const lessons = await tables.listRows<Lesson>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.lessons, queries: [Query.equal("training_class_id", [classId]), Query.limit(500)] });
  const completed = lessons.rows.filter((lesson) => lesson.status === "completed" && lesson.lesson_date.startsWith(month));
  if (completed.length === 0) return { month, lessonCount: 0, rows: [] };
  const attendance = await tables.listRows<AttendanceRecord>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.attendanceRecords, queries: [Query.equal("lesson_id", completed.map((lesson) => lesson.$id)), Query.limit(5000)] });
  const studentIds = [...new Set(attendance.rows.map((record) => record.student_id))];
  if (studentIds.length === 0) return { month, lessonCount: completed.length, rows: [] };
  const [students, photos] = await Promise.all([
    tables.listRows<Student>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.students, queries: [Query.equal("$id", studentIds), Query.limit(500)] }),
    tables.listRows<StudentDocument>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.studentDocuments, queries: [Query.equal("student_id", studentIds), Query.equal("document_type", ["profile_photo"]), Query.limit(500)] })
  ]);
  const photoByStudent = new Map(photos.rows.filter((photo) => photo.status !== "rejected").map((photo) => [photo.student_id, photo.$id]));
  return {
    month,
    lessonCount: completed.length,
    rows: students.rows.map((student) => {
      const statuses = attendance.rows.filter((record) => record.student_id === student.$id).map((record) => record.status as AttendanceStatus);
      return { student, photoDocumentId: photoByStudent.get(student.$id), ...attendanceRate(statuses) };
    }).sort((a, b) => a.student.full_name.localeCompare(b.student.full_name, "pt-BR"))
  };
}

export async function saveAttendanceBatch(actor: Profile, raw: unknown) {
  if (actor.role !== "admin") throw new Error("admin_required");
  const input = attendanceBatchSchema.parse(raw);
  const sheet = await getAttendanceSheet(input.lessonId);
  if (sheet.lesson.status === "cancelled") throw new Error("lesson_cancelled");
  if (sheet.rows.length === 0) throw new Error("attendance_roster_empty");
  assertCompleteAttendance(sheet.rows.map((row) => row.classEnrollment.$id), input.records);
  const existing = new Map(sheet.rows.filter((row) => row.attendance).map((row) => [row.classEnrollment.$id, row.attendance!.status as AttendanceStatus]));
  const correcting = requiresCorrectionReason(existing, input.records);
  if (correcting && !input.correctionReason) throw new Error("attendance_correction_reason_required");

  const { tables, config } = createAppwriteAdminClient();
  const transaction = await tables.createTransaction({ ttl: 60 });
  const now = new Date().toISOString();
  try {
    await Promise.all(input.records.map((record) => {
      const row = sheet.rows.find((item) => item.classEnrollment.$id === record.classEnrollmentId)!;
      const current = row.attendance;
      const changed = !current || current.status !== record.status;
      // Registro sem mudança (ex.: check-in confirmado) mantém autor e origem; mudança vira registro do professor.
      const recorded = { status: record.status, recorded_by_account_id: actor.account_id, source: "admin" as const, correction_reason: current ? input.correctionReason : undefined, updated_at: now };
      const data = changed ? recorded : { updated_at: now };
      return current
        ? tables.updateRow({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.attendanceRecords, rowId: current.$id, data, transactionId: transaction.$id })
        : tables.createRow<AttendanceRecord>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.attendanceRecords, rowId: attendanceId(sheet.lesson.$id, row.classEnrollment.$id), permissions: [], transactionId: transaction.$id, data: { lesson_id: sheet.lesson.$id, class_enrollment_id: row.classEnrollment.$id, enrollment_id: row.classEnrollment.enrollment_id, student_id: row.classEnrollment.student_id, ...recorded, created_at: now } });
    }));
    await tables.updateRow({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.lessons, rowId: sheet.lesson.$id, data: { status: "completed", teacher_confirmed_at: now, updated_at: now }, transactionId: transaction.$id });
    await tables.updateTransaction({ transactionId: transaction.$id, commit: true });
  } catch (error) {
    await tables.updateTransaction({ transactionId: transaction.$id, rollback: true }).catch(() => undefined);
    throw error;
  }
  invalidateTags(
    CACHE_TAGS.lesson(sheet.lesson.$id),
    CACHE_TAGS.classLessons(sheet.lesson.training_class_id),
    CACHE_TAGS.attendanceAll,
    ...sheet.rows.map((row) => CACHE_TAGS.attendance(row.classEnrollment.student_id))
  );
  await writeAuditEvent(correcting ? "attendance.corrected" : "attendance.recorded", actor.account_id, "lesson", sheet.lesson.$id, { records: input.records.length, correction_reason: input.correctionReason });
  return getAttendanceSheet(sheet.lesson.$id);
}
