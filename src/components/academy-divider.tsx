import { cn } from "@/lib/utils";

/** Gola do dobok com a costura acompanhando o decote. */
export function AcademyDivider({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex items-center text-foreground", className)}>
      <span className="h-1 flex-1 border-y border-current/40" />
      <svg viewBox="0 0 56 24" className="h-6 w-14 shrink-0" fill="none">
        <path d="M0 10h13l15 11 15-11h13" stroke="var(--primary-text)" strokeWidth="1.5" />
        <path d="M9 2h10l9 7 9-7h10L28 17Z" fill="currentColor" />
        <path d="m14 3 14 11L42 3" stroke="var(--card)" strokeOpacity=".46" strokeDasharray="2 1" />
      </svg>
      <span className="h-1 flex-1 border-y border-current/40" />
    </div>
  );
}
