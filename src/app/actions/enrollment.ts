"use server";

import type { RankKey } from "@/features/academy/ranks";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { resolveStudentProfile } from "@/features/students/access";
import { uploadStudentDocument } from "@/features/students/document-service";
import { saveEnrollmentDraft } from "@/features/students/enrollment-service";
import { requireProfile } from "@/lib/auth/session";
import { formatAddress } from "@/lib/address";
import type { Profile } from "@/features/auth/types";
import { guardianEnrollmentPath, ROUTES } from "@/lib/navigation/routes";
import { CACHE_TAGS } from "@/lib/cache/tags";

function extractAddress(formData: FormData): string | undefined {
  const address = String(formData.get("address") ?? "").trim();
  if (address) return address;

  const street = String(formData.get("address_street") ?? "").trim();
  const number = String(formData.get("address_number") ?? "").trim();
  const complement = String(formData.get("address_complement") ?? "").trim();
  const neighborhood = String(formData.get("address_neighborhood") ?? "").trim();
  const city = String(formData.get("address_city") ?? "").trim();
  const state = String(formData.get("address_state") ?? "").trim();
  const cep = String(formData.get("address_cep") ?? "").trim();

  if (street || number || city || cep) {
    return formatAddress({ street, number, complement, neighborhood, city, state, cep }) || undefined;
  }
  return undefined;
}

function enrollmentInput(formData: FormData) {
  const value = (key: string) => String(formData.get(key) ?? "");
  return {
    fullName: value("full_name"),
    cpf: value("cpf"),
    birthDate: value("birth_date"),
    whatsapp: value("whatsapp"),
    address: extractAddress(formData),
    emergencyContactName: value("emergency_contact_name"),
    emergencyContactRelationship: value("emergency_contact_relationship"),
    emergencyContactPhone: value("emergency_contact_phone"),
    startedAtTkd: value("started_at_tkd"),
    rankKey: (value("rank_key") || undefined) as RankKey | undefined,
    sex: (value("sex") || undefined) as "feminino" | "masculino" | undefined,
    trainingClassId: value("training_class_id"),
    healthCondition: (value("health_condition") || undefined) as "yes" | "no" | undefined,
    healthDetails: value("health_details") || undefined,
    medications: value("medications") || undefined,
    allergies: value("allergies") || undefined,
    injuries: value("injuries") || undefined,
    guardianContact: value("guardian_contact"),
    referralCode: value("referral_code"),
    requestedDueDay: value("requested_due_day") ? Number(value("requested_due_day")) : undefined
  };
}

function enrollmentPath(actor: Profile, profileId: string) {
  return actor.$id === profileId && actor.capabilities.includes("student")
    ? ROUTES.studentEnrollment
    : guardianEnrollmentPath(profileId);
}

async function persistEnrollment(actor: Profile, formData: FormData, submit: boolean) {
  const profileId = String(formData.get("target_profile_id") ?? "");
  const target = await resolveStudentProfile(actor, profileId);
  const draft = await saveEnrollmentDraft(target, actor, enrollmentInput(formData), false);
  const uploads = [
    ["profile_photo", formData.get("profile_photo")],
    ["medical_certificate", formData.get("medical_certificate")]
  ] as const;
  for (const [type, value] of uploads) {
    if (value instanceof File && value.size > 0) {
      await uploadStudentDocument(actor, target, draft.student.$id, type, value);
    }
  }
  if (submit) await saveEnrollmentDraft(target, actor, enrollmentInput(formData), true);
  const destination = enrollmentPath(actor, profileId);
  updateTag(CACHE_TAGS.enrollments);
  revalidatePath(destination);
  return destination;
}

export async function saveEnrollmentDraftAction(formData: FormData) {
  const actor = await requireProfile();
  const profileId = String(formData.get("target_profile_id") ?? "");
  const destination = enrollmentPath(actor, profileId);
  try {
    await persistEnrollment(actor, formData, false);
  } catch (error) {
    redirect(`${destination}?error=${error instanceof Error && error.message === "invalid_referral" ? "referral" : "save"}`);
  }
  redirect(`${destination}?saved=1`);
}

export async function submitEnrollmentAction(formData: FormData) {
  const actor = await requireProfile();
  const profileId = String(formData.get("target_profile_id") ?? "");
  const destination = enrollmentPath(actor, profileId);
  try {
    await persistEnrollment(actor, formData, true);
  } catch (error) {
    const reason = error instanceof Error ? error.message : null;
    redirect(`${destination}?error=${reason === "profile_photo_required" ? "photo" : reason === "invalid_referral" ? "referral" : "submit"}`);
  }
  redirect(`${destination}?submitted=1`);
}
