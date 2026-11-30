import "server-only";

import { ID } from "node-appwrite";
import { z } from "zod";
import type { Profile } from "@/features/auth/types";
import { isExamParticipantEnrolled } from "@/features/exams/rules";
import type { ExamParticipant } from "@/features/exams/types";
import type { Event } from "@/features/events/types";
import { resolveStudentProfile } from "@/features/students/access";
import type { Student } from "@/features/students/types";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";

const rowId = z.string().regex(/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,35}$/);
const orderTarget = z.object({ eventId: rowId, participantId: rowId });
const submitOrder = orderTarget.extend({
  profileId: rowId.optional(),
  model: z.string().trim().min(1).max(100),
  lengthCm: z.coerce.number().int().min(50).max(500)
});
const reviewOrder = orderTarget.extend({
  operation: z.enum(["confirm", "reopen"]),
  submittedAt: z.iso.datetime({ offset: true }),
  supplierReference: z.string().trim().max(100)
});

async function updateExamOrder(actor: Profile, input: z.infer<typeof orderTarget>, update: (
  participant: ExamParticipant,
  tables: ReturnType<typeof createAppwriteAdminClient>["tables"],
  databaseId: string,
  transactionId: string
) => Promise<{ data: Partial<ExamParticipant>; audit: string }>) {
  const { tables, config: { databaseId } } = createAppwriteAdminClient();
  const tableId = APPWRITE_IDS.tables.examParticipants;
  const transaction = await tables.createTransaction({ ttl: 60 });
  const transactionId = transaction.$id;
  try {
    const participant = await tables.getRow<ExamParticipant>({ databaseId, tableId, rowId: input.participantId, transactionId });
    if (participant.event_id !== input.eventId || !isExamParticipantEnrolled(participant)) throw new Error("belt_order_unavailable");
    const event = await tables.getRow<Event>({ databaseId, tableId: APPWRITE_IDS.tables.events, rowId: input.eventId, transactionId });
    if (event.event_type !== "belt_exam" || event.status === "cancelled") throw new Error("belt_order_unavailable");
    const { data, audit } = await update(participant, tables, databaseId, transactionId);
    const now = new Date().toISOString();
    await tables.updateRow({ databaseId, tableId, rowId: participant.$id, transactionId, data: { ...data, updated_at: now } });
    await tables.createRow({ databaseId, tableId: APPWRITE_IDS.tables.auditEvents, rowId: ID.unique(), transactionId, permissions: [], data: {
      actor_account_id: actor.account_id, event_type: audit, entity_type: "exam_participant",
      entity_id: participant.$id, metadata: JSON.stringify({ event_id: event.$id }), created_at: now
    } });
    await tables.updateTransaction({ transactionId, commit: true });
  } catch (error) {
    await tables.updateTransaction({ transactionId, rollback: true }).catch(() => undefined);
    throw error;
  }
}

export async function submitExamBeltOrder(actor: Profile, raw: unknown) {
  if (actor.role === "minor_student") throw new Error("guardian_required");
  if (actor.role === "admin") throw new Error("student_access_denied");
  const input = submitOrder.parse(raw);
  const profile = await resolveStudentProfile(actor, input.profileId);
  await updateExamOrder(actor, input, async (participant, tables, databaseId, transactionId) => {
    const student = await tables.getRow<Student>({ databaseId, tableId: APPWRITE_IDS.tables.students, rowId: participant.student_id, transactionId });
    if (student.profile_id !== profile.$id) throw new Error("student_access_denied");
    if (participant.belt_order_confirmed_at) throw new Error("belt_order_locked");
    return {
      data: {
        belt_order_model: input.model,
        belt_order_length_cm: input.lengthCm,
        belt_order_submitted_at: new Date().toISOString(),
        belt_order_supplier_reference: null
      },
      audit: "exam.belt_order_submitted"
    };
  });
}

export async function reviewExamBeltOrder(actor: Profile, raw: unknown) {
  if (actor.role !== "admin") throw new Error("admin_required");
  const input = reviewOrder.parse(raw);
  await updateExamOrder(actor, input, async (participant) => {
    if (!participant.belt_order_model || !participant.belt_order_length_cm || input.submittedAt !== participant.belt_order_submitted_at) {
      throw new Error("belt_order_conflict");
    }
    if (input.operation === "reopen") {
      if (!participant.belt_order_confirmed_at) throw new Error("belt_order_conflict");
      return { data: { belt_order_confirmed_at: null }, audit: "exam.belt_order_reopened" };
    }
    return {
      data: { belt_order_supplier_reference: input.supplierReference, belt_order_confirmed_at: new Date().toISOString() },
      audit: "exam.belt_order_confirmed"
    };
  });
}
