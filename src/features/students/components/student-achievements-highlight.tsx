import Link from "next/link";
import { Award } from "@/components/ui/icons";
import { Progress } from "@/components/ui/progress";
import { getPolicy } from "@/features/academy/config-service";
import { buildStudentConsistencyReport, type AchievementEntry } from "@/features/students/achievements-rules";
import { listStudentBadges } from "@/features/students/badge-service";
import { ROUTES } from "@/lib/navigation/routes";

export async function StudentAchievementsHighlight({ studentId, entries }: {
  studentId: string;
  entries: AchievementEntry[];
}) {
  const [policy, earned] = await Promise.all([
    getPolicy("gamification"),
    listStudentBadges(studentId).catch(() => [])
  ]);
  const { badges } = buildStudentConsistencyReport({
    entries,
    beltHistory: [],
    badges: policy.badges.filter(({ metric }) =>
      metric === "total_presences" || metric === "best_week_streak" || metric === "perfect_months"
    )
  });
  const next = badges.filter(({ unlocked }) => !unlocked).sort((a, b) => b.progressPct - a.progressPct)[0];
  const latest = earned[0];

  return (
    <section aria-labelledby="home-achievements-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="home-achievements-title" className="flex items-center gap-2 text-base font-semibold">
          <Award className="size-4 shrink-0 text-primary-text" aria-hidden="true" />
          Conquistas
        </h2>
        <Link className="inline-flex min-h-11 items-center text-sm font-medium text-primary-text hover:underline" href={ROUTES.studentAchievements} aria-label="Ver todas as conquistas">
          Ver todas
        </Link>
      </div>
      {next ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <p className="text-sm font-medium">{next.title}</p>
            <p className="text-sm text-muted-foreground tabular-nums">{next.currentValue} de {next.targetValue}</p>
          </div>
          <Progress value={next.progressPct} aria-label={next.title} />
        </div>
      ) : null}
      {latest ? <p className="text-sm text-muted-foreground">Última conquista · {latest.title}</p> : null}
    </section>
  );
}
