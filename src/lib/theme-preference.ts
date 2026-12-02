export const THEME_STORAGE_KEY = "theme";
export const DARK_MODE_QUERY = "(prefers-color-scheme: dark)";
export const THEME_COLORS = { light: "#f2f2f7", dark: "#000000" } as const;

export type ThemePreference = "system" | "light" | "dark";

export function normalizeThemePreference(value: string | null | undefined): ThemePreference {
  return value === "light" || value === "dark" ? value : "system";
}

export const themeBootstrap = `(() => {
  const root = document.documentElement;
  let stored;
  try { stored = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}); } catch {}
  const preference = stored === "light" || stored === "dark" ? stored : "system";
  root.dataset.themePreference = preference;
  root.dataset.theme = preference === "system"
    ? (matchMedia(${JSON.stringify(DARK_MODE_QUERY)}).matches ? "dark" : "light")
    : preference;
})();`;
