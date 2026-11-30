"use server";

import { revalidatePath, updateTag } from "next/cache";
import { reviewExamBeltOrder, submitExamBeltOrder } from "@/features/exams/belt-order-service";
import { requireProfile } from "@/lib/auth/session";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { adminExamPath, guardianExamsPath, ROUTES } from "@/lib/navigation/routes";

export async function saveExamBeltOrderAction(_previous: { error?: string; saved?: boolean }, formData: FormData): Promise<{ error?: string; saved?: boolean }> {
  const actor = await requireProfile();
  const eventId = String(formData.get("event_id") ?? "");
  const profileId = String(formData.get("profile_id") ?? "") || undefined;
  try {
    await submitExamBeltOrder(actor, {
      eventId, profileId,
      participantId: formData.get("participant_id"),
      model: formData.get("model"), lengthCm: formData.get("length_cm")
    });
  } catch (error) {
    const locked = error instanceof Error && error.message === "belt_order_locked";
    return { error: locked ? "O professor já conferiu este pedido. Peça a reabertura para enviar alterações." : "Não foi possível salvar. Confira o modelo e o comprimento entre 50 e 500 cm." };
  }
  updateTag(CACHE_TAGS.event(eventId));
  revalidatePath(profileId ? guardianExamsPath(profileId) : ROUTES.studentExams);
  return { saved: true };
}

export async function reviewExamBeltOrderAction(_previous: { error?: string; saved?: boolean }, formData: FormData): Promise<{ error?: string; saved?: boolean }> {
  const actor = await requireProfile("admin");
  const eventId = String(formData.get("event_id") ?? "");
  if (!/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,35}$/.test(eventId)) return { error: "Exame inválido." };
  const path = adminExamPath(eventId) + "/pedidos-de-faixa";
  try {
    await reviewExamBeltOrder(actor, {
      eventId, participantId: formData.get("participant_id"),
      submittedAt: formData.get("submitted_at"),
      operation: formData.get("operation"), supplierReference: String(formData.get("supplier_reference") ?? "")
    });
  } catch {
    return { error: "Não foi possível salvar. Confira o pedido atual e tente novamente." };
  }
  const profileId = String(formData.get("student_profile_id") ?? "");
  updateTag(CACHE_TAGS.event(eventId));
  revalidatePath(ROUTES.studentExams);
  if (/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,35}$/.test(profileId)) revalidatePath(guardianExamsPath(profileId));
  revalidatePath(path);
  return { saved: true };
}
