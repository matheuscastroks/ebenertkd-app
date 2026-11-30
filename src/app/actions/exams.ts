"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { addExamParticipant, cancelExamEvent, cancelExamParticipant, createExamEvent, recordExamResult, respondToExamInvitation } from "@/features/exams/service";
import type { PaidChargeDecision } from "@/features/exams/rules";
import { requireProfile } from "@/lib/auth/session";
import { reaisToCents } from "@/lib/money";
import { adminExamPath, guardianExamsPath, ROUTES } from "@/lib/navigation/routes";
import { CACHE_TAGS } from "@/lib/cache/tags";

export async function createExamEventAction(formData: FormData) {
  const admin = await requireProfile("admin");
  let eventId: string;
  try {
    const event = await createExamEvent(admin, { name: formData.get("name"), eventDate: formData.get("event_date"), location: formData.get("location") || undefined, defaultFeeCents: reaisToCents(formData.get("default_fee_reais")) });
    eventId = event.$id;
  } catch {
    redirect(`${ROUTES.adminExams}?error=create`);
  }
  updateTag(CACHE_TAGS.events);
  revalidatePath(ROUTES.adminExams);
  redirect(adminExamPath(eventId));
}

export async function addExamParticipantAction(formData: FormData) {
  const admin = await requireProfile("admin");
  const eventId = String(formData.get("event_id") ?? "");
  try {
    await addExamParticipant(admin, {
      eventId,
      studentId: formData.get("student_id"),
      replyDueOn: formData.get("reply_due_on"),
      targetRankKey: String(formData.get("target_rank_key") ?? ""),
      feeCents: reaisToCents(formData.get("fee_reais"))
    });
  } catch {
    redirect(`${adminExamPath(eventId)}?error=participant`);
  }
  updateTag(CACHE_TAGS.events);
  updateTag(CACHE_TAGS.billingCharges);
  revalidatePath(adminExamPath(eventId));
  redirect(`${adminExamPath(eventId)}?added=1`);
}

export async function recordExamResultAction(formData: FormData) {
  const admin = await requireProfile("admin");
  const eventId = String(formData.get("event_id") ?? "");
  try {
    await recordExamResult(admin, { participantId: formData.get("participant_id"), result: formData.get("result"), notes: formData.get("notes") || undefined });
  } catch {
    redirect(`${adminExamPath(eventId)}?error=result`);
  }
  updateTag(CACHE_TAGS.events);
  revalidatePath(adminExamPath(eventId));
  redirect(`${adminExamPath(eventId)}?graded=1`);
}

export async function cancelExamParticipantAction(formData: FormData) {
  const admin = await requireProfile("admin");
  const eventId = String(formData.get("event_id") ?? "");
  const decision = String(formData.get("financial_decision") ?? "") || undefined;
  try {
    await cancelExamParticipant(admin, String(formData.get("participant_id") ?? ""), decision as PaidChargeDecision | undefined);
  } catch {
    redirect(`${adminExamPath(eventId)}?error=cancel`);
  }
  updateTag(CACHE_TAGS.events);
  updateTag(CACHE_TAGS.billingCharges);
  revalidatePath(adminExamPath(eventId));
  redirect(`${adminExamPath(eventId)}?cancelled=1`);
}

export async function cancelExamEventAction(formData: FormData) {
  const admin = await requireProfile("admin");
  const eventId = String(formData.get("event_id") ?? "");
  try {
    await cancelExamEvent(admin, eventId);
  } catch {
    redirect(`${adminExamPath(eventId)}?error=event-cancel`);
  }
  updateTag(CACHE_TAGS.events);
  revalidatePath(ROUTES.adminExams);
  redirect(`${ROUTES.adminExams}?cancelled=1`);
}

export async function enrollEligibleStudentAction(formData: FormData) {
  const admin = await requireProfile("admin");
  const eventId = String(formData.get("event_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");
  try {
    // Sem taxa informada: o serviço usa a taxa da graduação alvo ou a padrão da banca.
    await addExamParticipant(admin, {
      eventId,
      studentId,
      replyDueOn: formData.get("reply_due_on"),
      targetRankKey: String(formData.get("target_rank_key") ?? ""),
    });
  } catch {
    redirect(`${ROUTES.adminExamEligibility}?error=enroll`);
  }
  updateTag(CACHE_TAGS.events);
  updateTag(CACHE_TAGS.billingCharges);
  revalidatePath(ROUTES.adminExamEligibility);
  revalidatePath(adminExamPath(eventId));
  redirect(`${ROUTES.adminExamEligibility}?enrolled=1`);
}

export async function respondToExamInvitationAction(formData: FormData) {
  const actor = await requireProfile();
  const profileId = String(formData.get("profile_id") ?? "") || undefined;
  const path = profileId ? guardianExamsPath(profileId) : ROUTES.studentExams;
  const response = formData.get("response");
  const participantId = String(formData.get("participant_id") ?? "");
  if (!participantId || participantId.length > 36 || (response !== "accept" && response !== "decline")) redirect(path + "?invite=error");
  try {
    await respondToExamInvitation(actor, participantId, response === "accept", profileId);
  } catch {
    redirect(path + "?invite=error");
  }
  revalidatePath(path);
  redirect(path + "?invite=" + (response === "accept" ? "accepted" : "declined"));
}
