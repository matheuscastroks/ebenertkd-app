import { Suspense, type ReactNode } from "react";
import Link from "next/link";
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
  const [next, ranking, earned, poomsae, referralTrials] = await Promise.all([
    trainingClass ? loadNextTraining(trainingClass) : null,
    student?.$id && trainingClass?.status === "active" ? getOwnClassAttendanceRanking(student, today).catch(() => undefined) : null,
    student?.$id ? listStudentBadges(student.$id).catch(() => null) : null,
    student?.$id ? listConfirmedPoomsaeRanks(student.$id).catch(() => null) : null,
    student?.$id && student.referral_code ? countConfirmedReferralTrials(student.$id).catch(() => null) : 0,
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
    <div className="space-y-6">
      {pendencies.length > 0 ? (
        <section aria-labelledby="pendencies-title" className="space-y-2.5">
          <h2 id="pendencies-title" className="text-base font-semibold">Pendências</h2>
          <div className="rounded-xl bg-card p-4 sm:p-5">
            <PendencyList items={pendencies} primaryKey={primary?.id} />
          </div>
        </section>
      ) : <p className="text-sm text-muted-foreground">Tudo em dia.</p>}

      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section aria-labelledby="home-class-title" className="min-w-0 divide-y divide-border rounded-xl bg-card px-4 sm:px-5">
          <div className="space-y-3 py-4">
            <div>
              <h2 id="home-class-title" className="text-base font-semibold">Minha turma</h2>
              <p className="text-sm text-muted-foreground">{trainingClass?.name || student?.training_class || "Turma a definir"}</p>
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-medium text-muted-foreground">Próximo treino</h3>
              <p className="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{formatNextTraining(next)}</p>
              {next?.location || trainingClass?.location ? <p className="text-sm text-muted-foreground">{next?.location || trainingClass?.location}</p> : null}
            </div>
          </div>
          {trainingClass?.status === "active" ? (
            <div className="space-y-1 py-4">
              <h3 className="text-sm font-medium text-muted-foreground">Ranking da turma · {month}</h3>
              {ranking?.position ? (
                <>
                  <p className="text-xl font-semibold tabular-nums">{ranking.position}º lugar{ranking.tied ? " · empate" : ""}</p>
                  <p className="text-sm text-muted-foreground">{ranking.presences} {ranking.presences === 1 ? "presença confirmada" : "presenças confirmadas"} · {ranking.rankedStudents} {ranking.rankedStudents === 1 ? "aluno com presença" : "alunos com presença"}</p>
                </>
              ) : (
                <p className="text-sm">{ranking === undefined ? "Ranking indisponível no momento." : "Sua posição aparece após a primeira presença confirmada do mês."}</p>
              )}
            </div>
          ) : null}
          <HomeDetailLink href={ROUTES.studentAttendance}>
            {summary.total ? `Frequência ${summary.rate}% · ${summary.attended} de ${summary.total} aulas` : "Ainda sem aulas registradas"}
          </HomeDetailLink>
        </section>

        <section aria-labelledby="home-progress-title" className="flex min-w-0 flex-col divide-y divide-border rounded-xl bg-card px-4 sm:px-5">
          <div className="flex-1 space-y-3 py-4">
            <h2 id="home-progress-title" className="text-base font-semibold">Minha evolução</h2>
            <div className="space-y-1.5">
              <h3 className="text-sm font-medium text-muted-foreground">Faixa atual</h3>
              {student?.rank_key ? <BeltBadge rankKey={student.rank_key} size="md" /> : <p className="text-sm">Faixa a definir</p>}
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-medium text-muted-foreground">Pontos de Espírito</h3>
              <p className="text-xl font-semibold tabular-nums sm:text-2xl">{points === null ? "—" : `${points} pts`}</p>
            </div>
          </div>
          <HomeDetailLink href={ROUTES.studentEvolution}>Ver evolução</HomeDetailLink>
          <HomeDetailLink href={ROUTES.studentAchievements}>Ver conquistas e pontos</HomeDetailLink>
        </section>
      </div>

      {student && trainingClass?.status === "active" ? (
        <Suspense fallback={null}>
          <StudentAchievementsHighlight earned={earned ?? []} entries={attendance.entries.map(({ lesson, record }) => ({
            lessonDate: lesson.lesson_date.slice(0, 10),
            status: record.status,
          }))} />
        </Suspense>
      ) : null}
      {footer ? <div className="border-t border-border pt-2">{footer}</div> : null}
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
