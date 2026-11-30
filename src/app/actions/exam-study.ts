"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { publishExamStudy } from "@/features/exams/study-service";
import { requireProfile } from "@/lib/auth/session";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { adminExamPath, ROUTES } from "@/lib/navigation/routes";

export async function publishExamStudyAction(formData: FormData) {
  const admin = await requireProfile("admin");
  const eventId = String(formData.get("event_id") ?? "");
  if (!/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,35}$/.test(eventId)) redirect(ROUTES.adminExams);
  const path = adminExamPath(eventId);
  try {
    await publishExamStudy(admin, {
      eventId, guidance: formData.get("guidance"), revision: formData.get("revision")
    });
  } catch {
    redirect(path + "?study=error");
  }
  updateTag(CACHE_TAGS.events);
  updateTag(CACHE_TAGS.event(eventId));
  revalidatePath(path);
  redirect(path + "?study=saved");
}
