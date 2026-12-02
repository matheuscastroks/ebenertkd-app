"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { confirmCurrentPoomsae } from "@/features/students/poomsae-confirmation";
import { requireProfile } from "@/lib/auth/session";
import { adminEnrollmentPath, ROUTES } from "@/lib/navigation/routes";

export async function confirmPoomsaeAction(studentId: string, rank: string) {
  const admin = await requireProfile("admin");
  const path = adminEnrollmentPath(studentId);
  try {
    await confirmCurrentPoomsae(admin, studentId, rank);
  } catch {
    redirect(path + "?error=poomsae");
  }
  revalidatePath(path);
  revalidatePath(ROUTES.studentAchievements);
  redirect(path + "?updated=poomsae");
}
