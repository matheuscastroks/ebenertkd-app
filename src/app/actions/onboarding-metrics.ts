"use server";

import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { getCurrentProfile } from "@/lib/auth/session";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";
import { saoPauloToday } from "@/lib/dates";
import { onboardingInteractionsCookie, parseOnboardingInteractions } from "@/features/onboarding/interaction-count";

const events = ["visit", "started", "finished", "student_value", "admin_value", "guardian_value"] as const;
type OnboardingEvent = (typeof events)[number];

export async function recordOnboardingEvent(event: OnboardingEvent) {
  if (!events.includes(event)) return;
  const profile = await getCurrentProfile();
  if (!profile || profile.status !== "active") return;
  if (event === "student_value" && !profile.capabilities.includes("student")) return;
  if (event === "admin_value" && profile.role !== "admin") return;
  if (event === "guardian_value" && !profile.capabilities.includes("guardian")) return;
  const now = new Date();
  const interactions = event.endsWith("_value")
    ? parseOnboardingInteractions((await cookies()).get(onboardingInteractionsCookie(profile.$id))?.value)
    : undefined;
  const period = event === "visit" ? saoPauloToday(now) : "first";
  const rowId = createHash("sha256").update(`onboarding:${profile.$id}:${event}:${period}`).digest("hex").slice(0, 36);
  const { tables, config } = createAppwriteAdminClient();
  await tables.createRow({
    databaseId: config.databaseId,
    tableId: APPWRITE_IDS.tables.auditEvents,
    rowId,
    permissions: [],
    data: {
      event_type: `onboarding.${event}`,
      entity_type: "profile",
      entity_id: profile.$id,
      metadata: JSON.stringify({ role: profile.role, interactions }),
      created_at: now.toISOString()
    }
  }).catch((error: unknown) => {
    if (!(error && typeof error === "object" && "code" in error && error.code === 409)) throw error;
  });
}
