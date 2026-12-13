import { ChevronDown } from "@/components/ui/icons";
import type { RankKey } from "@/features/academy/ranks";
import { BeltBadge } from "@/features/students/components/belt-badge";
import type { BeltRoadmapState, BeltRoadmapStep } from "@/features/students/journey-rules";
import { formatBusinessDateBr } from "@/lib/dates";

const STEP_LABELS: Record<BeltRoadmapState, string> = {
  achieved: "Conquistada",
  current: "Faixa atual",
  next: "Próxima faixa",
  upcoming: "Futura",
};

const STEP_STYLES: Record<BeltRoadmapState, string> = {
  achieved: "bg-muted",
  current: "bg-primary/15 ring-1 ring-inset ring-primary/80",
  next: "bg-card ring-1 ring-inset ring-muted-foreground",
  upcoming: "bg-background text-muted-foreground",
};

const NAMED_BELT_STYLE =
  "h-auto max-w-full whitespace-normal py-1 [&_.font-semibold]:whitespace-normal [&_.font-semibold]:[overflow-wrap:anywhere]";

export function StudentBeltRoadmap({
  roadmap,
  currentRankKey,
}: {
  roadmap: BeltRoadmapStep[];
  currentRankKey: RankKey;
}) {
  const nextStep = roadmap.find((step) => step.state === "next");

  return (
    <section aria-labelledby="roadmap-heading" className="min-w-0 rounded-xl bg-card px-4 pt-4 shadow-xs sm:px-5 sm:pt-5">
      <h2 id="roadmap-heading" className="text-base font-semibold">Trilha de faixas</h2>

      <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-x-5 gap-y-3 sm:flex sm:flex-wrap">
        <div className="min-w-0">
          <dt className="mb-1.5 text-xs font-medium text-muted-foreground">Faixa atual</dt>
          <dd>
            <BeltBadge
              rankKey={currentRankKey}
              showName
              size="md"
              className={`${NAMED_BELT_STYLE} min-h-7 ${STEP_STYLES.current}`}
            />
          </dd>
        </div>
        {nextStep && (
          <div className="min-w-0">
            <dt className="mb-1.5 text-xs font-medium text-muted-foreground">Próxima faixa</dt>
            <dd>
              <BeltBadge
                rankKey={nextStep.rankKey}
                showName
                size="md"
                className={`${NAMED_BELT_STYLE} min-h-7 ${STEP_STYLES.next}`}
              />
            </dd>
          </div>
        )}
      </dl>

      <ol aria-label="Ordem das faixas" role="list" className="my-4 flex list-none flex-wrap gap-2 sm:my-5">
        {roadmap.map((step) => (
          <li key={step.rankKey} aria-current={step.state === "current" ? "step" : undefined}>
            <BeltBadge
              rankKey={step.rankKey}
              nameOverride={step.achievedName}
              size="sm"
              className={`h-7 ${STEP_STYLES[step.state]}`}
            />
            <span className="sr-only">{STEP_LABELS[step.state]}</span>
          </li>
        ))}
      </ol>

      <details className="group border-t border-border">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-sm py-2 text-sm font-medium marker:hidden focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          Detalhes de todas as faixas
          <ChevronDown className="size-4 shrink-0 text-muted-foreground group-open:-scale-y-100" aria-hidden="true" />
        </summary>
        <ol role="list" className="grid list-none gap-x-6 pb-4 md:grid-cols-2 2xl:grid-cols-3">
          {roadmap.map((step) => (
            <li key={step.rankKey} className="min-w-0 border-t border-border py-2.5">
              <BeltBadge rankKey={step.rankKey} nameOverride={step.achievedName} showName size="sm" className={`${NAMED_BELT_STYLE} min-h-6`} />
              <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                <span className={step.state === "current" || step.state === "next" ? "font-semibold text-foreground" : undefined}>
                  {STEP_LABELS[step.state]}
                </span>
                {step.formName && <span className="wrap-anywhere">{step.formName}</span>}
                {step.achievedAt && (
                  <time dateTime={step.achievedAt} className="tabular-nums">
                    {formatBusinessDateBr(step.achievedAt)}
                  </time>
                )}
              </p>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
