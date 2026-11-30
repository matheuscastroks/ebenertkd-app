"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAcademyItem, setAcademyItemStatus } from "@/features/academy/items-service";
import { requireProfile } from "@/lib/auth/session";
import { ROUTES } from "@/lib/navigation/routes";

export async function createAcademyItemAction(formData: FormData) {
  const admin = await requireProfile("admin");
  try {
    await createAcademyItem(admin, {
      kind: formData.get("kind"),
      description: formData.get("description"),
      holderName: formData.get("holder_name") ?? undefined
    });
  } catch {
    redirect(ROUTES.adminItems + "?error=create");
  }
  revalidatePath(ROUTES.adminItems);
  redirect(ROUTES.adminItems + "?saved=created");
}

export async function setAcademyItemStatusAction(formData: FormData) {
  const admin = await requireProfile("admin");
  const status = formData.get("status");
  try {
    await setAcademyItemStatus(admin, formData.get("item_id"), status);
  } catch {
    redirect(ROUTES.adminItems + "?error=status");
  }
  revalidatePath(ROUTES.adminItems);
  redirect(ROUTES.adminItems + "?saved=" + (status === "delivered" ? "delivered" : "reopened"));
}
