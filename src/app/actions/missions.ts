"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth/session";
import { adminEnrollmentPath, ROUTES } from "@/lib/navigation/routes";
import { confirmMissionCompletion, publishTrainingMission } from "@/features/students/mission-service";

export async function publishTrainingMissionAction(formData: FormData) {
  const admin = await requireProfile("admin");
  const path = ROUTES.adminAcademyRules + "?aba=missoes";
  try {
    await publishTrainingMission(admin, formData);
  } catch {
    redirect(path + "&missao=erro");
  }
  revalidatePath(ROUTES.adminAcademyRules);
  revalidatePath(ROUTES.studentAchievements);
  redirect(path + "&missao=publicada");
}

export async function confirmTrainingMissionAction(studentId: string, missionId: string) {
  const admin = await requireProfile("admin");
  const path = adminEnrollmentPath(studentId);
  try {
    await confirmMissionCompletion(admin, studentId, missionId);
  } catch {
    redirect(path + "?error=mission");
  }
  revalidatePath(path);
  revalidatePath(ROUTES.studentAchievements);
  redirect(path + "?updated=mission");
}
