import { expect, it } from "vitest";
import { buildUpcomingTrainingSessions } from "./student-calendar-rules";
import type { Lesson, TrainingClass } from "./types";

it("replaces a rescheduled occurrence and uses its new location", () => {
  const trainingClass = {
    $id: "turma", name: "Juvenil", status: "active", weekdays: ["Terça"],
    start_time: "19:00", end_time: "20:00", location: "Sede"
  } as TrainingClass;
  const lesson = {
    $id: "aula", training_class_id: "turma", lesson_date: "2026-12-08",
    start_time: "19:30", end_time: "20:30", original_start_time: "19:00",
    location_override: "Ginásio", lesson_type: "regular", status: "open"
  } as Lesson;

  const schedule = { trainingClass, referenceDate: "2026-12-08", horizonDays: 0 };
  expect(buildUpcomingTrainingSessions({ ...schedule, lessons: [lesson] }))
    .toMatchObject([{ id: "aula", startTime: "19:30", location: "Ginásio" }]);
  expect(buildUpcomingTrainingSessions({ ...schedule, lessons: [{ ...lesson, status: "cancelled" }] }))
    .toEqual([]);
});
