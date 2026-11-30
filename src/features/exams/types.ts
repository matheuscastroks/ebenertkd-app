import type { Models } from "node-appwrite";
import type { Event, EventStatus } from "@/features/events/types";
import type { PaidChargeDecision } from "@/features/exams/rules";

/**
 * Visão de uma banca de exame sobre a linha de `events` (`event_type = belt_exam`).
 * Estado da banca: `planned` (data marcada, sem inscritos), `confirmed` (banca montada) e os terminais.
 */
export type ExamStudyGuidance = {
  guidance: string;
  revision: number;
  publishedAt: string;
};

export type ExamEvent = Models.Row & {
  study?: ExamStudyGuidance;
  name: string;
  event_date: string;
  location?: string | null;
  default_fee_cents: number;
  status: "planned" | "confirmed" | "completed" | "cancelled";
  created_by_account_id: string;
  created_at: string;
  updated_at: string;
};

export function examStatusOf(status: EventStatus): ExamEvent["status"] {
  if (status === "completed" || status === "cancelled") return status;
  return status === "registration_closed" || status === "in_progress" ? "confirmed" : "planned";
}

export function toExamEvent(row: Event): ExamEvent {
  const { exam_study_guidance: guidance, exam_study_revision: revision, exam_study_published_at: publishedAt, ...event } = row;
  return {
    ...event, name: row.title, event_date: row.starts_at, location: row.location_text, default_fee_cents: row.exam_fee_cents ?? 0, status: examStatusOf(row.status),
    study: guidance && revision && publishedAt ? { guidance, revision, publishedAt } : undefined
  };
}

export type ExamParticipant = Models.Row & {
  event_id: string;
  enrollment_id: string;
  student_id: string;
  target_rank_key: string;
  fee_cents: number;
  charge_id?: string | null;
  status: "registered" | "approved" | "failed" | "absent" | "cancelled" | "invited" | "declined";
  reply_due_on?: string | null;
  belt_order_model?: string | null;
  belt_order_length_cm?: number | null;
  belt_order_supplier_reference?: string | null;
  belt_order_submitted_at?: string | null;
  belt_order_confirmed_at?: string | null;
  result_notes?: string | null;
  financial_decision?: PaidChargeDecision | null;
  graded_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type BeltHistory = Models.Row & {
  certificate_status?: import("./certificate-rules").CertificateStatus | null;
  certificate_name?: string | null;
  certificate_academy?: string | null;
  certificate_professor?: string | null;
  certificate_revision?: number | null;
  certificate_issued_at?: string | null;
  certificate_delivered_at?: string | null;
  student_id: string;
  event_id: string;
  exam_participant_id: string;
  previous_rank_key: string;
  new_rank_key: string;
  /** Nome da faixa na época da promoção. Renomear a graduação depois não altera o histórico. */
  previous_belt_name: string;
  new_belt_name: string;
  achieved_at: string;
  created_at: string;
};
