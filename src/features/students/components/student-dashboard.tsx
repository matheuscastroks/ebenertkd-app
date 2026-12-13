import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, CircleCheck, Trophy, Zap } from "lucide-react";
import { StudentAvatar } from "./student-avatar";
import { getStudentPreviews } from "../people-preview";
import { profileAvatarUrl } from "@/features/profiles/avatar-url";
import { ChevronRightIcon } from "@/components/ui/chevron-right";
import type { Profile } from "@/features/auth/types";
import { listChargesForStudent } from "@/features/billing/charge-service";
import { getAttendanceHistory } from "@/features/classes/attendance-history-service";
import { getTrainingClass } from "@/features/classes/service";
import { loadNextTraining } from "@/features/classes/lesson-service";
import { formatNextTraining } from "@/features/families/next-training";
import { listStudentContracts } from "@/features/contracts/contract-service";
import { buildPendencies, primaryPendency } from "@/features/families/pendencies";
import { PendencyList } from "@/features/families/components/pendency-list";
import { getPolicy } from "@/features/academy/config-service";
import { evaluateParqStatus } from "@/features/students/parq-rules";
import { getLatestParqForStudent } from "@/features/students/parq-service";
import { saoPauloToday } from "@/lib/dates";
import { BeltBadge } from "./belt-badge";
import { spiritPointsBreakdown, spiritPointsTotal } from "../achievements-rules";
import { summarizeBadges } from "../badge-rules";
import { listStudentBadges } from "../badge-service";
import { listConfirmedPoomsaeRanks } from "../poomsae-confirmation";
import { countConfirmedReferralTrials } from "../referral-service";
import { getOwnClassAttendanceRanking } from "@/features/classes/class-ranking-service";
import { ROUTES, studentContractPath } from "@/lib/navigation/routes";
import { StudentAchievementsHighlight } from "./student-achievements-highlight";

export async function StudentDashboardDynamic({ profile, minor, footer }: { profile: Profile; minor: boolean; footer?: ReactNode }) {
  const [attendance, charges, contracts] = await Promise.all([
    getAttendanceHistory(profile),
    minor ? Promise.resolve("hidden" as const) : listChargesForStudent(profile).catch(() => null),
    minor ? Promise.resolve("hidden" as const) : listStudentContracts(profile).catch(() => null)
  ]);
  const student = attendance.student;
  const [trainingClass, latestParq, compliancePolicy] = await Promise.all([
    student?.training_class_id ? getTrainingClass(student.training_class_id).catch(() => null) : Promise.resolve(null),
    student?.$id ? getLatestParqForStudent(student.$id).catch(() => null) : Promise.resolve(null),
    getPolicy("compliance"),
  ]);
  const today = saoPauloToday();
  const parqAssessment = student?.$id ? evaluateParqStatus(latestParq, today, compliancePolicy) : null;
  const accountPhoto = profileAvatarUrl(profile.onboarding_preferences);
  const [next, ranking, earned, poomsae, referralTrials, enrollmentPhoto] = await Promise.all([
    trainingClass ? loadNextTraining(trainingClass) : null,
    student?.$id && trainingClass?.status === "active" ? getOwnClassAttendanceRanking(student, today).catch(() => undefined) : null,
    student?.$id ? listStudentBadges(student.$id).catch(() => null) : null,
    student?.$id ? listConfirmedPoomsaeRanks(student.$id).catch(() => null) : null,
    student?.$id && student.referral_code ? countConfirmedReferralTrials(student.$id).catch(() => null) : 0,
    student?.$id && !accountPhoto ? getStudentPreviews([student.$id]).then(people => people.get(student.$id)?.imageUrl).catch(() => undefined) : undefined,
  ]);
  const points = earned && poomsae && referralTrials !== null
    ? spiritPointsTotal(spiritPointsBreakdown(attendance.entries, summarizeBadges(earned).events, poomsae.length), referralTrials)
    : null;
  const month = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(new Date(`${today.slice(0, 7)}-01T00:00:00Z`));
  const pendencies = buildPendencies({
    studentStatus: student?.status,
    charges,
    contracts,
    parqStatus: parqAssessment?.status,
    parqExpiresAt: parqAssessment?.expiresAt,
    canSign: !minor,
    links: {
      enrollment: ROUTES.studentEnrollment,
      billing: ROUTES.studentBilling,
      contracts: ROUTES.studentContracts,
      contract: studentContractPath,
      parq: ROUTES.studentParq,
    }
  });
  const primary = primaryPendency(pendencies);
  const { summary } = attendance;

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:gap-6">
      <div className="min-w-0 space-y-5">
        {pendencies.length > 0 ? (
          <section aria-labelledby="pendencies-title" className="space-y-2">
            <h2 id="pendencies-title" className="text-base font-semibold">Pendências</h2>
            <div className="rounded-xl bg-card p-4 sm:p-5">
              <PendencyList items={pendencies} primaryKey={primary?.id} />
            </div>
          </section>
        ) : <p className="flex items-center gap-2 text-sm font-medium"><CircleCheck className="size-5 text-primary-text" aria-hidden="true" />Tudo em dia.</p>}
        <section aria-labelledby="home-class-title" className="min-w-0 rounded-xl bg-card px-4 sm:px-5">
          <div className="flex items-start gap-3 py-4">
            <CalendarDays className="size-10 shrink-0 rounded-xl bg-primary/10 p-2.5 text-primary-text" aria-hidden="true" />
            <div className="min-w-0 space-y-1">
              <h2 id="home-class-title" className="text-sm font-medium text-muted-foreground">Próximo treino</h2>
              <p className="text-xl font-semibold leading-snug tracking-tight tabular-nums sm:text-2xl">{formatNextTraining(next)}</p>
              <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{trainingClass?.name || student?.training_class || "Turma a definir"}{next?.location || trainingClass?.location ? ` · ${next?.location || trainingClass?.location}` : ""}</p>
            </div>
          </div>
          <div className="border-t border-border font-medium text-primary-text">
            <HomeDetailLink href={ROUTES.studentAttendance}>
              {summary.total ? `Frequência ${summary.rate}% · ${summary.attended} de ${summary.total} aulas` : "Ainda sem aulas registradas"}
            </HomeDetailLink>
          </div>
        </section>
      </div>
      <div className="min-w-0 space-y-5">
        <section className="overflow-hidden rounded-xl bg-card" aria-labelledby="home-progress-title">
          <div className="academy-panel flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
            <div className="flex min-w-0 items-center gap-3">
              <StudentAvatar name={profile.full_name} imageUrl={accountPhoto ?? enrollmentPhoto} sex={student?.sex} size="lg" className="size-14 shrink-0" />
              <div className="min-w-0 space-y-1.5">
                <h2 id="home-progress-title" className="text-xs font-semibold text-muted-foreground">Minha evolução</h2>
                <p className="text-lg font-semibold leading-tight tracking-tight [overflow-wrap:anywhere]">{profile.full_name}</p>
                {student?.rank_key ? <BeltBadge rankKey={student.rank_key} showName showRank={false} size="sm" className="max-w-full whitespace-normal [&>span:last-child]:whitespace-normal" /> : <p className="text-sm text-muted-foreground">Faixa a definir</p>}
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/15 text-primary-text sm:size-12">
                <Zap className="size-5 fill-primary/20 sm:size-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-medium text-muted-foreground">Pontos de Espírito</h3>
                <p className="text-xl font-semibold leading-tight tabular-nums text-primary-text">{points === null ? "—" : `${points} pts`}</p>
              </div>
            </div>
          </div>
          <div className="divide-y divide-border px-4 sm:px-5">
            {student && trainingClass?.status === "active" ? (
              <Suspense fallback={<div className="min-h-16" aria-busy="true" />}>
                <StudentAchievementsHighlight earned={earned ?? []} entries={attendance.entries.map(({ lesson, record }) => ({
                  lessonDate: lesson.lesson_date.slice(0, 10),
                  status: record.status,
                }))} />
              </Suspense>
            ) : null}
            <HomeDetailLink href={ROUTES.studentEvolution}>Ver evolução</HomeDetailLink>
          </div>
        </section>
        {trainingClass?.status === "active" ? (
          <section aria-labelledby="home-ranking-title" className="flex min-w-0 items-center gap-4 rounded-xl bg-card p-4 sm:gap-5 sm:p-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-warning-soft text-primary-text">
              <Trophy className="size-5 fill-primary/20" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <h2 id="home-ranking-title" className="text-sm font-medium text-muted-foreground">Ranking da turma · {month}</h2>
              {ranking?.position ? (
                <>
                  <p className="flex flex-wrap items-baseline gap-x-2 text-2xl font-semibold leading-tight tabular-nums sm:text-3xl">
                    {ranking.position}º lugar
                    {ranking.tied ? <span className="text-xs font-medium text-muted-foreground">Empate</span> : null}
                  </p>
                  <p className="text-sm text-muted-foreground">{ranking.presences} {ranking.presences === 1 ? "presença confirmada" : "presenças confirmadas"} · {ranking.rankedStudents} {ranking.rankedStudents === 1 ? "aluno com presença" : "alunos com presença"}</p>
                </>
              ) : (
                <p className="text-sm">{ranking === undefined ? "Ranking indisponível no momento." : "Sua posição aparece após a primeira presença confirmada do mês."}</p>
              )}
            </div>
          </section>
        ) : null}
      </div>
      {footer ? <div className="border-t border-border pt-2 xl:col-span-2">{footer}</div> : null}
    </div>
  );
}

function HomeDetailLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="flex min-h-12 items-center justify-between gap-3 rounded-sm py-3 text-sm transition-colors duration-(--duration-quick) hover:text-primary-text focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none">
      <span className="tabular-nums">{children}</span>
      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}
