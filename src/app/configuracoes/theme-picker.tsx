"use client";

import { Moon, Monitor, Sun } from "lucide-react";
import { setThemePreference, useThemePreference } from "@/components/appearance/theme-sync";

const choices = [
  { value: "system", label: "Sistema", icon: Monitor },
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Escuro", icon: Moon },
] as const;

export function ThemePicker() {
  const selected = useThemePreference();

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Tema do aplicativo</legend>
      <div className="grid max-w-md grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {choices.map(({ value, label, icon: Icon }) => (
          <label key={value} className="relative min-w-0">
            <input
              type="radio"
              name="theme"
              value={value}
              checked={selected === value}
              onChange={() => setThemePreference(value)}
              className="peer sr-only"
            />
            <span className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-1.5 text-sm font-medium text-muted-foreground transition-colors duration-(--duration-quick) peer-checked:bg-card peer-checked:text-foreground peer-checked:shadow-xs peer-focus-visible:outline-2 peer-focus-visible:outline-ring motion-reduce:transition-none sm:px-3">
              <Icon className="hidden size-4 shrink-0 min-[360px]:block" aria-hidden="true" />
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
