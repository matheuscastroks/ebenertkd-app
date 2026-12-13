import Link from "next/link";
import { AppIllustration } from "@/components/shared/app-illustration";
import { achievementIllustration } from "@/components/shared/illustration-catalog";
import { Suspense } from "react";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { InlineCardsSkeleton, MetricStripSkeleton } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { Profile } from "@/features/auth/types";
import { getPolicy } from "@/features/academy/config-service";
import { buildStudentConsistencyReport, spiritPointsTotal } from "@/features/students/achievements-rules";
import { EarnedBadges } from "@/features/students/components/earned-badges";
import { ConsistencyHeatmap } from "@/features/students/components/consistency-heatmap";
import { StudentMonthlyProgressChart } from "@/features/students/components/journey-charts";
import { getStudentJourneySnapshot } from "@/features/students/journey-service";
import { requireCapability } from "@/lib/auth/session";
import { toClientData } from "@/lib/client-data";
import { ROUTES } from "@/lib/navigation/routes";
import { Award, CheckCircle2, Flame } from "@/components/ui/icons";
import { generateReferralCodeAction } from "@/app/actions/referrals";
import { CopySharedLink } from "@/components/shared/copy-shared-link";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { countConfirmedReferralTrials } from "@/features/students/referral-service";
import { TrainingMissions } from "@/features/students/components/training-missions";

async function StudentAchievementsContent({ profile, referralError }: { profile: Profile; referralError: boolean }) {
  const [snapshot, gamification, billing] = await Promise.all([
    getStudentJourneySnapshot(profile), getPolicy("gamification"), getPolicy("billing")
  ]);

  if (!snapshot.student) {
    return (
      <EmptyState
        illustration="empty-journey"
        title="Preencha sua ficha para começar"
        description="Depois que o professor aprovar a ficha, sua sequência, medalhas e presenças aparecem aqui."
        action={
          <Button asChild className="min-h-11">
            <Link href={ROUTES.studentEnrollment}>Preencher ficha</Link>
          </Button>
        }
      />
    );
  }

  const points = snapshot.spiritPoints;
  const code = snapshot.student.referral_code;
  const referralTrials = code ? await countConfirmedReferralTrials(snapshot.student.$id) : 0;
  const referralPoints = referralTrials * 80;
  const totalPoints = spiritPointsTotal(points, referralTrials);
  const report = buildStudentConsistencyReport({
    badges: gamification.badges,
    spiritPoints: totalPoints,
    entries: snapshot.attendanceEntries,
    beltHistory: snapshot.beltHistory,
    earnedBadges: snapshot.earnedBadges,
    startedAt:
      snapshot.student.started_at_tkd ??
      snapshot.enrollment?.contract_start ??
      snapshot.student.created_at,
  });

  return (
    <div className="space-y-6">
      {points ? (
        <section aria-labelledby="spirit-points-title" className="space-y-1 border-b border-border pb-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 id="spirit-points-title" className="text-base font-semibold">Pontos de Espírito</h2>
            <p className="text-2xl font-semibold tabular-nums text-primary-text">{totalPoints} pts</p>
          </div>
          <details className="text-sm">
            <summary className="min-h-11 cursor-pointer rounded-sm py-3 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">Como ganhei os pontos</summary>
            <dl className="grid max-w-3xl gap-x-6 gap-y-2 pb-2 sm:grid-cols-2">
            <div><dt>Treinos confirmados</dt><dd className="text-muted-foreground">{points.attendance} pts</dd></div>
            <div><dt>Bônus de 3 treinos na semana</dt><dd className="text-muted-foreground">{points.streak} pts</dd></div>
            <div><dt>Seminários e campeonatos</dt><dd className="text-muted-foreground">{points.events} pts</dd></div>
            <div><dt>Poomsae confirmado</dt><dd className="text-muted-foreground">{points.poomsae} pts</dd></div>
            {referralPoints > 0 ? <div><dt>Aulas experimentais por indicação</dt><dd className="text-muted-foreground">{referralPoints} pts</dd></div> : null}
            </dl>
          </details>
        </section>
      ) : null}
      {billing.referral_reward_enabled && snapshot.student.status === "active" ? (
        <section aria-labelledby="referral-heading" className="space-y-3 rounded-xl bg-card p-5 shadow-xs">
          <h2 id="referral-heading" className="text-base font-semibold">Convide um amigo</h2>
          <p className="text-sm text-muted-foreground">Ganhe 80 pontos quando o professor confirmar a aula experimental do seu convidado.</p>
          {profile.role !== "minor_student" ? (
            <p className="text-sm text-muted-foreground">Se o convidado se matricular e pagar a primeira mensalidade, você ganha {billing.referral_reward_percent === 100 ? "uma isenção" : `${billing.referral_reward_percent}% de desconto`} em uma mensalidade futura.</p>
          ) : null}
          {referralError ? <p role="alert" className="text-sm text-destructive">Não foi possível gerar o código. Tente novamente.</p> : null}
          {code ? <>
            <p className="text-sm">Seu código <span className="font-mono font-semibold">{code}</span></p>
            <CopySharedLink path={`/compartilhar/indicacao/${code}`} label="Copiar link de indicação" />
          </> : <form action={generateReferralCodeAction}><FormSubmitButton>Gerar código de indicação</FormSubmitButton></form>}
        </section>
      ) : null}
      {snapshot.student.status === "active" ? (
        <Suspense fallback={null}><TrainingMissions studentId={snapshot.student.$id} /></Suspense>
      ) : null}
      <dl
        aria-label="Indicadores de constância"
        className="grid grid-cols-2 gap-x-5 gap-y-4 lg:grid-cols-4"
      >
        <div className="min-w-0">
          <dt className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <Flame className="size-4 text-primary-text" aria-hidden="true" />
            Sequência atual
          </dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
            {report.currentWeekStreak} {report.currentWeekStreak === 1 ? "semana" : "semanas"}
          </dd>
          <dd className="text-xs text-muted-foreground tabular-nums">
            Recorde pessoal: {report.bestWeekStreak} semanas
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-sm font-medium text-muted-foreground">Treinos concluídos</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
            {report.totalPresences}
          </dd>
          <dd className="text-xs text-muted-foreground">presenças confirmadas no tatame</dd>
        </div>

        <div className="min-w-0">
          <dt className="text-sm font-medium text-muted-foreground">Meses exemplares</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
            {report.perfectMonthsCount}
          </dd>
          <dd className="text-xs text-muted-foreground">meses completos sem faltas</dd>
        </div>

        <div className="min-w-0">
          <dt className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <Award className="size-4 text-primary-text" aria-hidden="true" />
            Conquistas
          </dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-success-foreground">
            {report.unlockedCount}/{report.badges.length}
          </dd>
          <dd className="text-xs text-muted-foreground">marcos desbloqueados</dd>
        </div>
      </dl>

      <div className="grid grid-cols-1 gap-6 border-y border-border py-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className="min-w-0">
          <h2 className="mb-3 text-base font-semibold">Mapa de presenças</h2>
          <ConsistencyHeatmap weeks={report.heatmapWeeks} />
        </section>

        <section className="min-w-0">
          <h2 className="mb-2 text-base font-semibold">Presenças por mês</h2>
          <StudentMonthlyProgressChart series={snapshot.monthlySeries} />
        </section>
      </div>

      <EarnedBadges badges={toClientData(snapshot.earnedBadges)} heading="Eventos e exames" />

      <section aria-labelledby="badges-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="badges-heading" className="text-base font-semibold">
            Medalhas
          </h2>
          <p className="text-xs text-muted-foreground">
            Faltas justificadas por saúde ou imprevistos não quebram sua sequência.
          </p>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] items-stretch gap-x-4 gap-y-7">
          {report.badges.map((badge) => (
            <div
              key={badge.id}
              className="flex min-w-0 flex-col gap-3 rounded-xl bg-card p-4 [overflow-wrap:anywhere]"
            >
              <div className="flex-1 space-y-3">
                <div className="flex items-start gap-3">
                  <AppIllustration name={achievementIllustration(badge)} context="recognition" framed subdued={!badge.unlocked} />
                  <div className="min-w-0 flex-1 space-y-2">
                    <h3 className="text-sm font-semibold text-foreground">{badge.title}</h3>
                    {badge.unlocked ? (
                      <StatusBadge tone="success" className="max-w-full whitespace-normal break-words">
                        <CheckCircle2 className="mr-1 size-3" aria-hidden="true" />
                        Obtida
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone="neutral" className="max-w-full whitespace-normal break-words">Em progresso · {badge.progressPct}%</StatusBadge>
                    )}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{badge.description}</p>
              </div>

              <div className="space-y-1">
                <Progress value={badge.progressPct} className="h-2" />
                <p className="text-right text-xs text-muted-foreground tabular-nums">
                  {Math.min(badge.currentValue, badge.targetValue)}/{badge.targetValue}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default async function StudentAchievementsPage({ searchParams }: { searchParams?: Promise<{ indicacao?: string }> }) {
  const [profile, query] = await Promise.all([requireCapability("student"), searchParams]);

  return (
    <PortalShell
      profile={profile}
      title="Faixa"
      subtitle="Sua sequência de treinos, medalhas e presenças."
    >
      <div className="w-full min-w-0 space-y-6">
        <Suspense
          fallback={
            <div className="space-y-6">
              <MetricStripSkeleton
                items={[
                  { label: "Sequência atual" },
                  { label: "Treinos concluídos", hint: "presenças confirmadas no tatame" },
                  { label: "Meses exemplares", hint: "meses completos sem faltas" },
                  { label: "Conquistas", hint: "marcos desbloqueados" },
                ]}
                label="Carregando indicadores de constância…"
              />
              <div className="grid grid-cols-1 gap-6 border-y border-border py-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <section className="min-w-0">
                  <h2 className="mb-3 text-base font-semibold">Mapa de presenças</h2>
                  <Skeleton className="h-36 w-full" />
                </section>
                <section className="min-w-0">
                  <h2 className="mb-2 text-base font-semibold">Presenças por mês</h2>
                  <Skeleton className="h-36 w-full" />
                </section>
              </div>
              <section aria-labelledby="badges-heading" className="space-y-3">
                <h2 id="badges-heading" className="text-base font-semibold">Medalhas</h2>
                <InlineCardsSkeleton count={4} columns={2} label="Carregando medalhas…" />
              </section>
            </div>
          }
        >
          <StudentAchievementsContent profile={profile} referralError={query?.indicacao === "erro"} />
        </Suspense>
      </div>
    </PortalShell>
  );
}
