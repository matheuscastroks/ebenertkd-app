import Link from "next/link";
import { Medal } from "lucide-react";
import { AppIllustration } from "@/components/shared/app-illustration";
import { achievementIllustration, earnedBadgeIllustrations } from "@/components/shared/illustration-catalog";
import { Progress } from "@/components/ui/progress";
import { getPolicy } from "@/features/academy/config-service";
import { buildStudentConsistencyReport, type AchievementEntry } from "@/features/students/achievements-rules";
import type { StudentBadgeRow } from "@/features/students/badge-service";
import { ROUTES } from "@/lib/navigation/routes";

export async function StudentAchievementsHighlight({ earned, entries }: {
  earned: StudentBadgeRow[];
  entries: AchievementEntry[];
}) {
  const policy = await getPolicy("gamification");
  const { badges } = buildStudentConsistencyReport({
    entries,
    beltHistory: [],
    badges: policy.badges.filter(({ metric }) =>
      metric === "total_presences" || metric === "best_week_streak" || metric === "perfect_months"
    )
  });
  const next = badges.filter(({ unlocked }) => !unlocked).sort((a, b) => b.progressPct - a.progressPct)[0];
  const latest = earned[0];

  const illustration = next ? achievementIllustration(next) : latest ? earnedBadgeIllustrations[latest.kind] : null;
  const remaining = next?.metric === "total_presences" ? next.targetValue - next.currentValue : null;

  return (
    <section aria-labelledby="home-achievements-title" className="min-w-0">
      <div className="flex items-center gap-3 sm:gap-5">
        {illustration ? <AppIllustration context="achievement" name={illustration} className="w-17 sm:w-24 lg:w-28" /> : null}
        <div className="min-w-0 flex-1 space-y-2">
          <h3 id="home-achievements-title" className="text-xs font-semibold text-muted-foreground">Conquistas</h3>
          {next ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                <p className="font-semibold [overflow-wrap:anywhere]">{next.title}</p>
                <p className="text-xs font-medium tabular-nums text-muted-foreground">{next.currentValue} de {next.targetValue}</p>
              </div>
              <Progress value={next.progressPct} aria-label={next.title} className="h-2.5" />
              {remaining !== null ? <p className="text-xs text-muted-foreground">Falta{remaining === 1 ? "" : "m"} {remaining} {remaining === 1 ? "treino" : "treinos"} para conquistar.</p> : null}
            </>
          ) : !latest ? <p className="text-sm text-muted-foreground">Suas conquistas aparecem aqui conforme você treina.</p> : null}
          {latest ? <p className="flex items-start gap-1.5 text-xs text-muted-foreground"><Medal className="size-4 shrink-0 text-primary-text" aria-hidden="true" /><span>Última conquista · {latest.title}</span></p> : null}
        </div>
      </div>
      <Link className="inline-flex min-h-11 items-center text-sm font-medium text-primary-text hover:underline" href={ROUTES.studentAchievements} aria-label="Ver todas as conquistas">
        Ver conquistas
      </Link>
    </section>
  );
}
