"use server";

import { cookies } from "next/headers";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  adultLoginSchema,
  adultRegistrationSchema,
  minorLoginSchema,
  recoveryConfirmationSchema,
  recoverySchema
} from "@/features/auth/schemas";
import {
  confirmPasswordRecovery,
  assertMinorLoginAllowed,
  clearMinorLoginAttempts,
  createAdultAccount,
  createEmailSession,
  requestPasswordRecovery,
  resolveMinorEmail,
  promoteMinorToAdult,
  writeAuditEvent
} from "@/features/auth/service";
import { resolveDashboardPath } from "@/lib/auth/auth-utils";
import { APPWRITE_SESSION_COOKIE } from "@/lib/appwrite/ids";
import { ROUTES } from "@/lib/navigation/routes";
import { normalizeSharedPath } from "@/lib/navigation/shared-links";
import { appwriteSessionCookie, createAppwriteSessionClient } from "@/lib/appwrite/session";
import { getCurrentProfile } from "@/lib/auth/session";
import { revokePushSubscription } from "@/features/notifications/push-service";
import { invalidateTags } from "@/lib/cache/invalidate";
import { CACHE_TAGS } from "@/lib/cache/tags";

const genericLoginError = encodeURIComponent("Credenciais inválidas.");

async function persistSession(secret: string, expire: string) {
  const cookie = appwriteSessionCookie(expire);
  (await cookies()).set(cookie.name, secret, cookie.options);
}

async function redirectForCurrentProfile(returnPath: string | null) {
  const profile = await getCurrentProfile();
  if (profile?.role === "admin") {
    await writeAuditEvent("auth.admin.login", profile.account_id, "profile", profile.$id).catch(() => undefined);
  }
  redirect(profile ? returnPath ?? resolveDashboardPath(profile.role) : "/?error=account_unavailable" + sharedLoginQuery(returnPath));
}

function sharedLoginQuery(path: string | null) {
  return path ? "&continuar=" + encodeURIComponent(path) : "";
}

export async function loginAdultAction(formData: FormData) {
  const returnPath = normalizeSharedPath(formData.get("continuar"));
  const parsed = adultLoginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) redirect(`/?error=invalid_credentials&context=adult&message=${genericLoginError}${sharedLoginQuery(returnPath)}`);
  try {
    const session = await createEmailSession(parsed.data.email, parsed.data.password);
    await persistSession(session.secret, session.expire);
  } catch {
    redirect(`/?error=invalid_credentials&context=adult&message=${genericLoginError}${sharedLoginQuery(returnPath)}`);
  }
  await redirectForCurrentProfile(returnPath);
}

export async function loginMinorAction(formData: FormData) {
  const returnPath = normalizeSharedPath(formData.get("continuar"));
  const parsed = minorLoginSchema.safeParse({ username: formData.get("username"), password: formData.get("password") });
  if (!parsed.success) redirect(`/?error=invalid_credentials&context=minor&message=${genericLoginError}${sharedLoginQuery(returnPath)}`);
  try {
    const requestHeaders = await headers();
    const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const attemptKey = `${ip}:${parsed.data.username}`;
    assertMinorLoginAllowed(attemptKey);
    const email = await resolveMinorEmail(parsed.data.username);
    const session = await createEmailSession(email, parsed.data.password);
    await persistSession(session.secret, session.expire);
    clearMinorLoginAttempts(attemptKey);
  } catch {
    redirect(`/?error=invalid_credentials&context=minor&message=${genericLoginError}${sharedLoginQuery(returnPath)}`);
  }
  await redirectForCurrentProfile(returnPath);
}

export async function promoteMinorAction(formData: FormData) {
  const admin = await (await import("@/lib/auth/session")).requireProfile("admin");
  const minorProfileId = String(formData.get("minor_profile_id") ?? "").trim();
  const parsedEmail = recoverySchema.safeParse({ email: formData.get("email") });
  const retainGuardianAccess = formData.get("retain_guardian_access") === "on";

  const returnParams = new URLSearchParams();
  const q = String(formData.get("q") ?? "").trim();
  const page = String(formData.get("page") ?? "").trim();
  if (q) returnParams.set("q", q);
  if (page && page !== "1") returnParams.set("page", page);

  const buildUrl = (extra: Record<string, string>) => {
    const params = new URLSearchParams(returnParams);
    for (const [key, value] of Object.entries(extra)) {
      params.set(key, value);
    }
    const qs = params.toString();
    return qs ? `${ROUTES.adminStudentAccess}?${qs}` : ROUTES.adminStudentAccess;
  };

  if (!minorProfileId || !parsedEmail.success) redirect(buildUrl({ error: "promotion" }));
  try {
    await promoteMinorToAdult(minorProfileId, parsedEmail.data.email, admin.account_id, retainGuardianAccess);
  } catch {
    redirect(buildUrl({ error: "promotion" }));
  }
  redirect(buildUrl({ promoted: "1" }));
}

export async function registerAdultAction(formData: FormData) {
  const returnPath = normalizeSharedPath(formData.get("continuar"));
  const parsed = adultRegistrationSchema.safeParse({
    fullName: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
    accountType: formData.get("account_type")
  });
  if (!parsed.success) redirect("/?error=registration_invalid&context=cadastro" + sharedLoginQuery(returnPath));
  try {
    await createAdultAccount(parsed.data);
  } catch {
    redirect("/?error=registration_failed&context=cadastro" + sharedLoginQuery(returnPath));
  }
  redirect("/?registered=1&context=cadastro" + sharedLoginQuery(returnPath));
}

export async function requestRecoveryAction(formData: FormData) {
  const parsed = recoverySchema.safeParse({ email: formData.get("email") });
  if (parsed.success) await requestPasswordRecovery(parsed.data.email);
  redirect("/recuperar?sent=1");
}

export async function confirmRecoveryAction(formData: FormData) {
  const parsed = recoveryConfirmationSchema.safeParse({
    userId: formData.get("userId"), secret: formData.get("secret"), password: formData.get("password")
  });
  if (!parsed.success) redirect("/recuperar/confirmar?error=invalid");
  try {
    await confirmPasswordRecovery(parsed.data.userId, parsed.data.secret, parsed.data.password);
  } catch {
    redirect("/recuperar/confirmar?error=invalid");
  }
  redirect("/?message=password_updated");
}

export async function logoutAction(formData?: FormData) {
  const endpoint = formData?.get("push_endpoint");
  const current = await getCurrentProfile().catch(() => null);
  if (typeof endpoint === "string" && endpoint.length > 0 && endpoint.length <= 2048) {
    try {
      const actor = current;
      if (actor) await revokePushSubscription(actor, endpoint);
    } catch {
      // Push cleanup must not block signing out; revoke is scoped to actor + endpoint.
    }
  }
  try {
    const appwrite = await createAppwriteSessionClient();
    await appwrite?.account.deleteSession({ sessionId: "current" });
  } catch {
    // Remove the local cookie even if the remote session is already expired.
  }
  (await cookies()).delete(APPWRITE_SESSION_COOKIE);
  if (current) invalidateTags(CACHE_TAGS.profileAccount(current.account_id));
  redirect("/");
}
