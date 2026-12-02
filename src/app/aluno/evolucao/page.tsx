import Link from "next/link";
import { Suspense } from "react";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, BookOpen } from "@/components/ui/icons";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { getBeltContext } from "@/features/academy/config-service";
import type { Profile } from "@/features/auth/types";
import { FirstStepCompletion } from "@/features/onboarding/components/first-step-completion";
import { BeltProgressionPill } from "@/features/students/components/belt-progression-pill";
import { StudentBeltRoadmap } from "@/features/students/components/student-belt-roadmap";
import { getStudentJourneySnapshot } from "@/features/students/journey-service";
import { requireCapability } from "@/lib/auth/session";
import { formatBusinessDateBr } from "@/lib/dates";
import { ROUTES } from "@/lib/navigation/routes";

const PANEL_GRID = "grid items-start gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]";
const PANEL = "min-w-0 rounded-xl bg-card p-4 shadow-xs sm:p-5";

async function StudentEvolutionContent({ profile }: { profile: Profile }) {
  const [snapshot, { formLabel }] = await Promise.all([getStudentJourneySnapshot(profile), getBeltContext()]);

  if (!snapshot.student) {
    return (
      <EmptyState
        illustration="empty-journey"
        title="Preencha sua ficha para acompanhar a faixa"
        description="Depois que o professor aprovar a ficha, o progresso para o próximo exame aparece aqui."
        action={
          <Button asChild className="min-h-11">
            <Link href={ROUTES.studentEnrollment}>Preencher ficha</Link>
          </Button>
        }
      />
    );
  }

  const { readiness, roadmap, beltHistory } = snapshot;

  return (
    <div className="space-y-4 sm:space-y-6">
      {!profile.onboarding_completed_at && (snapshot.student.rank_key || beltHistory.length > 0) && (
        <FirstStepCompletion profileId={profile.$id} step={ROUTES.studentEvolution} />
      )}

      <StudentBeltRoadmap roadmap={roadmap} currentRankKey={readiness.currentRankKey} />

      <div className={PANEL_GRID}>
        <section aria-labelledby="readiness-heading" className={PANEL}>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <h2 id="readiness-heading" className="text-base font-semibold">
              {readiness.isBlackBelt ? "Estudo da faixa" : "Critérios para o exame"}
            </h2>
            {!readiness.isBlackBelt && (
              <StatusBadge tone={readiness.isPedagogicallyReady ? "success" : "info"}>
                {readiness.isPedagogicallyReady
                  ? "Critérios mínimos atingidos"
                  : `${readiness.overallProgressPct}% da meta técnica`}
              </StatusBadge>
            )}
          </div>

          {!readiness.isBlackBelt && (
            <div className="mt-5 space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
                  <span id="attendance-progress-label" className="font-medium">Treinos na faixa atual</span>
                  <span className="font-semibold tabular-nums">
                    {readiness.presencesSinceLastBelt} de {readiness.minPresencesRequired} aulas
                  </span>
                </div>
                <Progress aria-labelledby="attendance-progress-label" value={readiness.presenceProgressPct} className="h-2.5" />
                <p className="text-xs text-muted-foreground">
                  {readiness.remainingPresences === 0
                    ? "Presenças mínimas cumpridas."
                    : `Faltam ${readiness.remainingPresences} presença${readiness.remainingPresences === 1 ? "" : "s"} para o exame.`}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
                  <span id="time-progress-label" className="font-medium">Tempo na faixa atual</span>
                  <span className="font-semibold tabular-nums">
                    {Math.floor(readiness.monthsInCurrentBelt)} de {readiness.minMonthsRequired} meses
                  </span>
                </div>
                <Progress aria-labelledby="time-progress-label" value={readiness.timeProgressPct} className="h-2.5" />
                <p className="text-xs text-muted-foreground">
                  {readiness.remainingDays === 0
                    ? "Tempo mínimo cumprido."
                    : `Faltam cerca de ${readiness.remainingDays} dia${readiness.remainingDays === 1 ? "" : "s"} na faixa atual.`}
                </p>
              </div>
            </div>
          )}

          <div className="mt-5 space-y-3 border-t border-border pt-4">
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-muted-foreground">{formLabel} atual</dt>
                <dd className="mt-0.5 font-semibold wrap-anywhere">{readiness.currentForm ?? "Não definido"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Próximo {formLabel}</dt>
                <dd className="mt-0.5 font-semibold wrap-anywhere">{readiness.nextForm ?? "Aperfeiçoamento"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Na faixa atual desde</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">{formatBusinessDateBr(readiness.beltStartDate)}</dd>
              </div>
            </dl>
            <Button asChild variant="outline" size="sm" className="min-h-11 max-w-full">
              <Link href={ROUTES.studentStudies} className="h-auto whitespace-normal">
                <BookOpen className="size-4" aria-hidden="true" />
                <span className="wrap-anywhere">Estudar {readiness.currentForm ?? formLabel}</span>
              </Link>
            </Button>
          </div>
        </section>

        <section aria-labelledby="belt-history-heading" className={PANEL}>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h2 id="belt-history-heading" className="text-base font-semibold">Histórico de graduações</h2>
            <Button asChild variant="ghost" size="sm" className="min-h-11">
              <Link href={ROUTES.studentExams}>
                Ver exames
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {beltHistory.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Suas promoções de faixa aprovadas em exame ficarão registradas aqui.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {beltHistory.map((item) => (
                <li key={item.$id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <BeltProgressionPill
                    fromRankKey={item.previous_rank_key}
                    toRankKey={item.new_rank_key}
                    fromName={item.previous_belt_name}
                    toName={item.new_belt_name}
                    size="sm"
                  />
                  <time dateTime={item.achieved_at} className="text-xs tabular-nums text-muted-foreground">
                    {formatBusinessDateBr(item.achieved_at)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function StudentEvolutionSkeleton() {
  return (
    <div aria-busy="true" aria-label="Carregando progresso" className="space-y-4 sm:space-y-6">
      <div className={PANEL}>
        <Skeleton className="h-5 w-32" />
        <div className="my-4 flex flex-wrap gap-5">
          <Skeleton className="h-11 w-36" />
          <Skeleton className="h-11 w-36" />
        </div>
        <Skeleton className="h-7 w-full" />
        <Skeleton className="mt-4 h-6 w-44" />
      </div>
      <div className={PANEL_GRID}>
        <div className={PANEL}>
          <Skeleton className="mb-5 h-5 w-36" />
          <Skeleton className="mb-4 h-12 w-full" />
          <Skeleton className="mb-4 h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
        <div className={PANEL}>
          <Skeleton className="h-5 w-44" />
          <Skeleton className="mt-4 h-8 w-full" />
        </div>
      </div>
    </div>
  );
}

export default async function StudentEvolutionPage() {
  const profile = await requireCapability("student");

  return (
    <PortalShell profile={profile} title="Progresso" subtitle="Sua trilha de faixas e os critérios para o próximo exame.">
      <Suspense fallback={<StudentEvolutionSkeleton />}>
        <StudentEvolutionContent profile={profile} />
      </Suspense>
    </PortalShell>
  );
}
