"use client";

import { DojangInsignia } from "./dojang-insignia";
import { DojangScene } from "./dojang-scene";
import { cn } from "@/lib/utils";
import type { IllustrationName } from "./illustration-catalog";

const contexts = {
  event: "size-20 sm:size-28",
  achievement: "aspect-square w-24 max-w-full",
  recognition: "aspect-square w-16 max-w-full",
  empty: "size-28 sm:size-36",
  auth: "min-h-0 w-full max-w-sm flex-1 shrink self-center",
} as const;

/** Decorative art: the surrounding text always carries the meaning and actions. */
export function AppIllustration({ name, context, framed = false, subdued = false, className }: {
  name: IllustrationName;
  context: keyof typeof contexts;
  framed?: boolean;
  subdued?: boolean;
  className?: string;
}) {
  return (
    <span data-illustration={name} aria-hidden="true" className={cn("inline-flex shrink-0 items-center justify-center", contexts[context], framed && "overflow-hidden bg-muted/65 p-1", subdued && "grayscale opacity-60", className)}>
      {name.startsWith("achievement-") || name.startsWith("badge-")
        ? <DojangInsignia name={name} />
        : <DojangScene name={name} />}
    </span>
  );
}
