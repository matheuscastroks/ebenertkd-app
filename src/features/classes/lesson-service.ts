import "server-only";

import { z } from "zod";
import { publishAnnouncement } from "@/features/notifications/notification-service";
import { DAY_INDEX_TO_WEEKDAY, type NextClassSchedule } from "@/features/classes/schedule";
import { buildUpcomingTrainingSessions } from "@/features/classes/student-calendar-rules";
import { listAllRows } from "@/lib/appwrite/all-rows";
import { saoPauloToday, formatBusinessDateBr } from "@/lib/dates";
import { createHash } from "node:crypto";
import { AppwriteException, Query } from "node-appwrite";
import type { Profile } from "@/features/auth/types";
import { lessonSchema } from "@/features/classes/schemas";
import { canonicalLessonDate } from "@/features/classes/attendance-rules";
import type { Lesson, TrainingClass } from "@/features/classes/types";
import { writeAuditEvent } from "@/features/auth/service";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";
import { invalidateTags } from "@/lib/cache/invalidate";
import { CACHE_TAGS } from "@/lib/cache/tags";

export const lessonDateTime = (date: string) => `${canonicalLessonDate(date)}T12:00:00.000Z`;
export const lessonId = (classId: string, date: string, startTime: string) => createHash("sha256").update(`${classId}:${date}:${startTime}`).digest("hex").slice(0, 36);

export async function createLesson(actor: Profile, raw: unknown) {
  if (actor.role !== "admin") throw new Error("admin_required");
  const input = lessonSchema.parse(raw);
  const date = canonicalLessonDate(input.lessonDate);
  const { tables, config } = createAppwriteAdminClient();
  const trainingClass = await tables.getRow<TrainingClass>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.trainingClasses, rowId: input.trainingClassId });
  if (trainingClass.status !== "active") throw new Error("training_class_inactive");
  const rowId = lessonId(trainingClass.$id, date, input.startTime);
  const now = new Date().toISOString();
  try {
    const lesson = await tables.createRow<Lesson>({
      databaseId: config.databaseId,
      tableId: APPWRITE_IDS.tables.lessons,
      rowId,
      permissions: [],
      data: { training_class_id: trainingClass.$id, lesson_date: lessonDateTime(date), start_time: input.startTime, end_time: input.endTime, lesson_type: input.lessonType, status: "open", created_by_account_id: actor.account_id, created_at: now, updated_at: now }
    });
    invalidateTags(CACHE_TAGS.classLessons(trainingClass.$id));
    await writeAuditEvent("lesson.created", actor.account_id, "lesson", lesson.$id, { lesson_type: input.lessonType, lesson_date: date });
    return lesson;
  } catch (error) {
    if (!(error instanceof AppwriteException) || error.code !== 409) throw error;
    return tables.getRow<Lesson>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.lessons, rowId });
  }
}

export async function listLessonsForDate(date: string) {
  const { tables, config } = createAppwriteAdminClient();
  const result = await tables.listRows<Lesson>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.lessons, queries: [Query.equal("lesson_date", [lessonDateTime(date)]), Query.orderAsc("start_time"), Query.limit(100)] });
  return result.rows;
}

export async function listLessonsForClass(classId: string, date?: string) {
  const { tables, config } = createAppwriteAdminClient();
  const queries = [Query.equal("training_class_id", [classId]), Query.limit(500)];
  const result = await tables.listRows<Lesson>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.lessons, queries });
  const canonicalDate = date ? canonicalLessonDate(date) : undefined;
  return result.rows
    .filter((lesson) => !canonicalDate || lesson.lesson_date.slice(0, 10) === canonicalDate)
    .sort((a, b) => `${b.lesson_date}:${b.start_time}`.localeCompare(`${a.lesson_date}:${a.start_time}`));
}
const lessonChangeSchema = z.object({
  classId: z.string().min(1).max(36),
  date: z.iso.date(),
  operation: z.enum(["cancel", "change"]),
  start: z.string(),
  end: z.string(),
  location: z.string().trim().max(160)
});

export async function publishLessonChange(actor: Profile, raw: unknown) {
  if (actor.role !== "admin") throw new Error("admin_required");
  const input = lessonChangeSchema.parse(raw);
  const { tables, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const trainingClass = await tables.getRow<TrainingClass>({ databaseId, tableId: APPWRITE_IDS.tables.trainingClasses, rowId: input.classId });
  const weekday = DAY_INDEX_TO_WEEKDAY[new Date(lessonDateTime(input.date)).getUTCDay()];
  if (trainingClass.status !== "active" || !trainingClass.weekdays.includes(weekday) || input.date < saoPauloToday()) {
    throw new Error("lesson_not_editable");
  }

  const originalStart = trainingClass.start_time;
  const dayLessons = (await listLessonsForDate(input.date)).filter(lesson => lesson.training_class_id === input.classId);
  const current = dayLessons.find(lesson => (lesson.original_start_time ?? lesson.start_time) === originalStart && lesson.lesson_type === "regular");
  if (current && current.status !== "open") throw new Error("lesson_not_editable");
  if (current) {
    const records = await tables.listRows({ databaseId, tableId: APPWRITE_IDS.tables.attendanceRecords, queries: [Query.equal("lesson_id", [current.$id]), Query.limit(1)] });
    if (records.rows.length > 0) throw new Error("lesson_has_attendance");
  }
  const cancel = input.operation === "cancel";
  const currentStart = current?.start_time ?? originalStart;
  const currentEnd = current?.end_time ?? trainingClass.end_time;
  const currentLocation = current?.location_override ?? trainingClass.location ?? "";
  const start = cancel ? currentStart : input.start || currentStart;
  const end = cancel ? currentEnd : input.end || currentEnd;
  const location = cancel ? currentLocation : input.location || currentLocation;
  if (!cancel && start === currentStart && end === currentEnd && location === currentLocation) throw new Error("lesson_unchanged");
  const validated = lessonSchema.parse({ trainingClassId: input.classId, lessonDate: input.date, startTime: start, endTime: end });
  if (!cancel && dayLessons.some(lesson => lesson.$id !== current?.$id && lesson.status !== "cancelled" && lesson.start_time < end && lesson.end_time > start)) {
    throw new Error("lesson_overlap");
  }
  const rowId = current?.$id ?? lessonId(input.classId, input.date, originalStart);
  const now = new Date().toISOString();
  const fields = {
    start_time: validated.startTime,
    end_time: validated.endTime,
    original_start_time: originalStart,
    location_override: location || null,
    status: cancel ? "cancelled" : "open",
    updated_at: now
  };
  if (current) {
    await tables.updateRow({ databaseId, tableId: APPWRITE_IDS.tables.lessons, rowId, data: fields });
  } else {
    await tables.createRow({ databaseId, tableId: APPWRITE_IDS.tables.lessons, rowId, permissions: [],
      data: { ...fields, training_class_id: input.classId, lesson_date: lessonDateTime(input.date), lesson_type: "regular", created_by_account_id: actor.account_id, created_at: now }
    });
  }

  invalidateTags(CACHE_TAGS.classLessons(input.classId), CACHE_TAGS.lesson(rowId), CACHE_TAGS.attendanceAll);
  const title = cancel ? "Aula cancelada" : "Horário ou local da aula atualizado";
  const date = formatBusinessDateBr(input.date);
  const suffix = cancel ? "" : " · " + start + " às " + end + (location ? " · " + location : "");
  try {
    await publishAnnouncement(actor, { title, body: trainingClass.name + " · " + date + suffix, audience: "class", audienceId: input.classId });
    return { notified: true };
  } catch {
    return { notified: false };
  }
}

export async function loadNextTraining(trainingClass: TrainingClass, now = new Date()): Promise<NextClassSchedule | null> {
  const today = saoPauloToday(now);
  const horizon = new Date(Date.parse(today) + 14 * 86400000).toISOString().slice(0, 10);
  const lessons = await listAllRows<Lesson>(APPWRITE_IDS.tables.lessons, [
    Query.equal("training_class_id", [trainingClass.$id]),
    Query.greaterThanEqual("lesson_date", lessonDateTime(today)),
    Query.lessThanEqual("lesson_date", lessonDateTime(horizon))
  ]);
  const completed = new Set(lessons.filter(lesson => lesson.status === "completed").map(lesson => lesson.$id));
  const next = buildUpcomingTrainingSessions({ trainingClass, lessons, referenceDate: today, horizonDays: 14 })
    .find(session => !completed.has(session.id) && Date.parse(session.date + "T" + session.endTime + ":00-03:00") > now.getTime());
  if (!next) return null;
  const isToday = next.date === today;
  const dayLabel = isToday ? "Hoje" : new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" }).format(new Date(next.date + "T12:00:00Z"));
  return { ...next, isToday, dayLabel };
}
