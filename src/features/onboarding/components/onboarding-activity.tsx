"use client";

import { useEffect } from "react";
import { recordOnboardingEvent } from "@/app/actions/onboarding-metrics";
import { saoPauloToday } from "@/lib/dates";
import { maxOnboardingInteractions, onboardingInteractionsCookie, parseOnboardingInteractions } from "../interaction-count";

export function OnboardingActivity({ profileId }: { profileId: string }) {
  useEffect(() => {
    let pending = false;
    const prefix = `${onboardingInteractionsCookie(profileId)}=`;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    const readCount = () => {
      const stored = document.cookie.split("; ").find((item) => item.startsWith(prefix));
      return parseOnboardingInteractions(stored?.slice(prefix.length));
    };
    const writeCount = (count: number) => {
      document.cookie = `${prefix}${count}; Path=/; SameSite=Strict; Max-Age=2592000${secure}`;
    };
    if (readCount() === undefined) writeCount(0);

    function countInteraction(event: MouseEvent) {
      if (!event.isTrusted || !(event.target instanceof Element) ||
        !event.target.closest("a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab]")) return;
      const count = readCount() ?? 0;
      if (count >= maxOnboardingInteractions) return;
      writeCount(count + 1);
    }
    function visit() {
      if (document.visibilityState !== "visible" || pending) return;
      const key = `onboarding-last-visit:${profileId}`;
      const day = saoPauloToday();
      try {
        if (localStorage.getItem(key) === day) return;
      } catch { /* Server-side deduplication still applies. */ }
      pending = true;
      void recordOnboardingEvent("visit").then(() => {
        localStorage.setItem(key, day);
      }).catch(() => undefined).finally(() => { pending = false; });
    }
    visit();
    document.addEventListener("visibilitychange", visit);
    document.addEventListener("click", countInteraction, true);
    return () => {
      document.removeEventListener("visibilitychange", visit);
      document.removeEventListener("click", countInteraction, true);
    };
  }, [profileId]);
  return null;
}
