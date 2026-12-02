"use client";

import { useEffect } from "react";
import { recordOnboardingEvent } from "@/app/actions/onboarding-metrics";
import { ROUTES } from "@/lib/navigation/routes";

export const firstStepsChanged = "first-steps-changed";

export function firstStepsKey(profileId: string) {
  return `first-steps:v2:${profileId}`;
}

export function readFirstSteps(raw: string | null): string[] {
  try {
    const saved: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function completeFirstStep(profileId: string, step: string) {
  try {
    const key = firstStepsKey(profileId);
    const completed = readFirstSteps(localStorage.getItem(key));
    if (completed.includes(step)) return;
    localStorage.setItem(key, JSON.stringify([...completed, step]));
    window.dispatchEvent(new Event(firstStepsChanged));
  } catch {
    // The task remains usable if browser storage is unavailable.
  }
}

export function FirstStepCompletion({ profileId, step, value }: {
  profileId: string;
  step?: string;
  value?: "admin_value" | "guardian_value";
}) {
  useEffect(() => {
    function completeWhenVisible() {
      if (document.visibilityState !== "visible") return;
      if (step) completeFirstStep(profileId, step);
      const event = value ?? (step === ROUTES.studentCalendar || step === ROUTES.studentEvolution ? "student_value" : undefined);
      if (event) void recordOnboardingEvent(event).catch(() => undefined);
    }
    completeWhenVisible();
    document.addEventListener("visibilitychange", completeWhenVisible);
    return () => document.removeEventListener("visibilitychange", completeWhenVisible);
  }, [profileId, step, value]);
  return null;
}
