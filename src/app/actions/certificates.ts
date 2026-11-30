"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth/session";
import { updateCertificate } from "@/features/exams/certificate-service";

export async function updateCertificateAction(formData: FormData) {
  const actor = await requireProfile("admin");
  const path = "/admin/eventos/exames/certificados";
  try {
    await updateCertificate(actor, { historyId: formData.get("history_id"), name: formData.get("name"), status: formData.get("status") });
  } catch (error) {
    if (error instanceof Error && error.message === "certificate_unsupported_characters") redirect(path + "?result=font");
    redirect(path + "?result=error");
  }
  revalidatePath(path);
  revalidatePath("/certificados");
  redirect(path + "?result=saved");
}
