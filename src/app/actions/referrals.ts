"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { confirmReferralTrial, generateReferralCode } from "@/features/students/referral-service";
import { requireCapability, requireProfile } from "@/lib/auth/session";
import { adminEnrollmentPath, ROUTES } from "@/lib/navigation/routes";

export async function generateReferralCodeAction() {
  const actor = await requireCapability("student");
  try {
    await generateReferralCode(actor);
  } catch {
    redirect(ROUTES.studentAchievements + "?indicacao=erro");
  }
  revalidatePath(ROUTES.studentAchievements);
  redirect(ROUTES.studentAchievements);
}

export async function confirmReferralTrialAction(studentId: string, enrollmentId: string) {
  const admin = await requireProfile("admin");
  const destination = adminEnrollmentPath(studentId);
  try {
    await confirmReferralTrial(admin, studentId, enrollmentId);
  } catch {
    redirect(destination + "?error=referral");
  }
  revalidatePath(destination);
  revalidatePath(ROUTES.studentAchievements);
  redirect(destination + "?updated=referral");
}
