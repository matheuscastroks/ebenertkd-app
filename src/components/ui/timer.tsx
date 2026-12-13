"use client";

import { Timer as TimerPrimitive } from "@ark-ui/react/timer";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Timer({ className, ...props }: ComponentProps<typeof TimerPrimitive.Root>) {
  return <TimerPrimitive.Root data-slot="timer" className={cn("tabular-nums", className)} {...props} />;
}

export function TimerArea({ className, ...props }: ComponentProps<typeof TimerPrimitive.Area>) {
  return <TimerPrimitive.Area data-slot="timer-area" className={cn("flex items-center gap-1.5", className)} {...props} />;
}

export function TimerItem({ className, ...props }: ComponentProps<typeof TimerPrimitive.Item>) {
  return <TimerPrimitive.Item data-slot="timer-item" className={cn("font-semibold text-foreground", className)} {...props} />;
}

export function TimerSeparator({ children = ":", className, ...props }: ComponentProps<typeof TimerPrimitive.Separator>) {
  return <TimerPrimitive.Separator data-slot="timer-separator" className={cn("text-muted-foreground", className)} {...props}>{children}</TimerPrimitive.Separator>;
}

export function remainingMsUntilDate(date: string | Date, now = Date.now()) {
  const target = new Date(date).getTime();
  return Number.isFinite(target) ? Math.max(0, target - now) : 0;
}
