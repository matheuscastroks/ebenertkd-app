"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, ChevronUp, Circle } from "@/components/ui/icons";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { OnboardingRole } from "../types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export type ChecklistItem = {
  id: string;
  label: string;
  href: string;
  completed: boolean;
  hint?: string;
};

export function OnboardingChecklist({
  role,
  items,
  prompt,
  onChoose,
}: {
  role: OnboardingRole;
  items: ChecklistItem[];
  prompt?: string;
  onChoose?: (item: ChecklistItem) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);

  const completedCount = items.filter((i) => i.completed).length;

  if (completedCount === items.length) {
    return null; // All done, don't clutter dashboard
  }
  const progressPercent = Math.round((completedCount / items.length) * 100);

  const roleTitles: Record<OnboardingRole, string> = {
    admin: "Primeiros Passos da Gestão",
    adult_student: "Trilha Inicial do Praticante",
    minor_student: "Primeiros Passos no Dojang",
    guardian: "Primeiros Passos do Responsável",
  };

  return (
    <section>
      <header className="px-2 pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {prompt ?? roleTitles[role]}
              </h2>
              <p className="text-sm text-muted-foreground">
                {completedCount} de {items.length} etapas concluídas ({progressPercent}%)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-expanded={!collapsed}
              aria-label={collapsed ? "Expandir checklist" : "Recolher checklist"}
            >
              {collapsed ? (
                <ChevronDown className="size-4" />
              ) : (
                <ChevronUp className="size-4" />
              )}
            </Button>
          </div>
        </div>
        <Progress value={progressPercent} aria-valuenow={progressPercent} aria-label="Etapas concluídas" className="mt-2" />
      </header>

      {!collapsed && (
        <ul className="divide-y divide-border border-t border-border">
            <TooltipProvider>{items.map((item) => {
              const link = (
              <Link
                key={item.id}
                href={item.href}
                onClick={(event) => {
                  if (!item.completed && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) onChoose?.(item);
                }}
                className={cn(
                  "flex min-h-11 items-center gap-2.5 px-2 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
                  item.completed
                    ? "text-muted-foreground"
                    : "text-foreground font-medium"
                )}
              >
                {item.completed ? (
                  <CheckCircle2 className="size-4 text-success-foreground shrink-0" />
                ) : (
                  <Circle className="size-4 text-muted-foreground shrink-0" />
                )}
                <span>{item.label}</span>
              </Link>
              );
              return <li key={item.id}>{item.hint ? <Tooltip><TooltipTrigger asChild>{link}</TooltipTrigger><TooltipContent>{item.hint}</TooltipContent></Tooltip> : link}</li>;
            })}</TooltipProvider>
        </ul>
      )}
    </section>
  );
}
