import type { Models } from "node-appwrite";

export const WEEKDAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export type TrainingClass = Models.Row & {
  name: string;
  weekdays: Weekday[];
  start_time: string;
  end_time: string;
  location?: string | null;
  capacity?: number | null;
  status: "active" | "inactive";
  created_by_account_id: string;
  created_at: string;
  updated_at: string;
};

export type ClassEnrollment = Models.Row & {
  training_class_id: string;
  enrollment_id: string;
  student_id: string;
  status: "active" | "ended";
  started_at: string;
  ended_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type Lesson = Models.Row & {
  training_class_id: string;
  lesson_date: string;
  start_time: string;
  end_time: string;
  original_start_time?: string | null;
  location_override?: string | null;
  lesson_type: "regular" | "makeup";
  status: "open" | "completed" | "cancelled";
  teacher_confirmed_at?: string | null;
  created_by_account_id: string;
  created_at: string;
  updated_at: string;
};

export type AttendanceRecord = Models.Row & {
  lesson_id: string;
  class_enrollment_id: string;
  enrollment_id: string;
  student_id: string;
  status: "present" | "absent" | "excused";
  recorded_by_account_id: string;
  correction_reason?: string | null;
  /** Quem originou o registro: chamada do professor, check-in, justificativa do aluno ou falta automática. */
  source?: "admin" | "check_in" | "justification" | "auto" | null;
  justification?: string | null;
  check_in_distance_m?: number | null;
  checked_in_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type AttendanceCalendarEntry = { lesson: Lesson; trainingClass?: TrainingClass; record?: AttendanceRecord };
