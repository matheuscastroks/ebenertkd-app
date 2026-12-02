"use client";

import { useEffect, useSyncExternalStore } from "react";
import { DARK_MODE_QUERY, normalizeThemePreference, THEME_COLORS, THEME_STORAGE_KEY, type ThemePreference } from "@/lib/theme-preference";

const CHANGE_EVENT = "academy-theme-change";

function getPreference() {
  return normalizeThemePreference(document.documentElement.dataset.themePreference);
}

function applyTheme(preference: ThemePreference) {
  const root = document.documentElement;
  const theme = preference === "system"
    ? (window.matchMedia(DARK_MODE_QUERY).matches ? "dark" : "light")
    : preference;
  root.dataset.themePreference = preference;
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function useThemePreference() {
  return useSyncExternalStore(subscribe, getPreference, () => "system" as const);
}

export function useResolvedTheme() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme === "dark" ? "dark" : "light",
    () => "system" as const,
  );
}

export function setThemePreference(preference: ThemePreference) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // A escolha também funciona durante a sessão quando o navegador bloqueia armazenamento.
  }
  applyTheme(preference);
}

export function ThemeSync() {
  useEffect(() => {
    const media = window.matchMedia(DARK_MODE_QUERY);
    const syncSystemTheme = () => applyTheme(getPreference());
    const syncOtherTab = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        applyTheme(normalizeThemePreference(event.newValue));
      }
    };

    syncSystemTheme();
    media.addEventListener("change", syncSystemTheme);
    window.addEventListener("storage", syncOtherTab);
    return () => {
      media.removeEventListener("change", syncSystemTheme);
      window.removeEventListener("storage", syncOtherTab);
    };
  }, []);

  return null;
}
