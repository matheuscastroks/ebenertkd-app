import Link from "next/link";
import { ChevronRight } from "@/components/ui/icons";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import type { Profile } from "@/features/auth/types";
import { formatNextTraining } from "@/features/families/next-training";
import { StudentAvatar } from "@/features/students/components/student-avatar";
import { BeltBadge } from "@/features/students/components/belt-badge";
import { loadDependentSnapshots, studentStatusLabel, studentStatusTone } from "@/features/families/dependent-snapshot";
import { primaryPendency } from "@/features/families/pendencies";
import { dependentSummaryPath } from "@/features/families/paths";
import { PendencyList } from "./pendency-list";
import { ROUTES } from "@/lib/navigation/routes";

/**
 * Painel da família: um cartão por filho. Primário: quem é e o que está pendente.
 * Secundário: próximo treino e frequência. As áreas do filho ficam nos segmentos da tela dele.
 * A única ação laranja vai para a pendência mais urgente da família inteira.
 */
export async function GuardianMinorsOverview({ guardian, minors }: { guardian: Profile; minors: Profile[] }) {
  if (!minors.length) return <EmptyState illustration="empty-family" title="Nenhum dependente cadastrado" description="Cadastre um filho ou dependente para preencher a matrícula e acompanhar os treinos."
    action={<Button asChild className="min-h-11"><Link href={ROUTES.guardianDependents}>Cadastrar dependente</Link></Button>} />;
  const data = await loadDependentSnapshots(guardian, minors);
  const urgent = data.flatMap(({ minor, pendencies }) => pendencies.map((item) => ({ ...item, key: `${minor.$id}:${item.id}` })))
    .sort((a, b) => a.priority - b.priority);
  const primaryKey = primaryPendency(urgent)?.key;

  return <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">{data.map(({ minor, student, summary, next, trainingClass, pendencies, photoDocumentId }) => {
    const firstName = minor.full_name.split(" ")[0];
    const hasPrimaryAction = pendencies.some((item) => `${minor.$id}:${item.id}` === primaryKey);
    return <Card key={minor.$id} aria-labelledby={`dependent-${minor.$id}`} elevation={hasPrimaryAction ? "raised" : "flat"} className="@container/family min-w-0 only:col-span-full">
      <CardHeader className="academy-panel pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <StudentAvatar name={minor.full_name} photoDocumentId={photoDocumentId} size="md" className="size-14" />
          <div className="min-w-0 flex-1 space-y-1">
            <h2 id={`dependent-${minor.$id}`} className="text-lg font-semibold">
              <Link href={dependentSummaryPath(minor.$id)} className="-my-2.5 block min-h-11 py-2.5 [overflow-wrap:anywhere] leading-6 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{minor.full_name}</Link>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <BeltBadge rankKey={student?.rank_key} />
              <StatusBadge tone={studentStatusTone(student?.status)}>{studentStatusLabel(student?.status)}</StatusBadge>
            </div>
          </div>
          <Link href={dependentSummaryPath(minor.$id)} aria-label={`Abrir ${minor.full_name}`} className="inline-flex min-h-11 shrink-0 items-center gap-1 self-start rounded-lg px-2 text-sm font-medium text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-ring">
            <span className="sr-only @min-[25rem]/family:not-sr-only">Abrir</span><ChevronRight className="size-5 sm:size-4" aria-hidden="true" />
          </Link>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-5 text-sm">
        <section aria-label={`Pendências de ${firstName}`}>
          <PendencyList items={pendencies} primaryKey={primaryKey} keyPrefix={`${minor.$id}:`} subject={minor.full_name} emptyLabel={`Nada pendente para ${firstName}.`} />
        </section>
        <dl className="mt-auto grid grid-cols-1 gap-3 border-t border-border pt-4 @min-[23rem]/family:grid-cols-2">
          <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]"><dt className="text-muted-foreground">Próximo treino</dt><dd className="text-base font-semibold tabular-nums">{formatNextTraining(next)}</dd>{trainingClass ? <dd className="text-muted-foreground">{trainingClass.name}</dd> : null}</div>
          <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]"><dt className="text-muted-foreground">Frequência</dt><dd className="text-base font-semibold tabular-nums">{summary.total ? `${summary.rate}% · ${summary.attended} de ${summary.total} aulas` : "Ainda sem aulas registradas"}</dd></div>
        </dl>
      </CardContent>
    </Card>;
  })}</div>;
}
