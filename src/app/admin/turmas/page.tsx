import { Suspense } from "react";
import { ClassManager, TRAINING_CLASS_COLUMNS } from "@/features/classes/components/class-manager";
import { listTrainingClasses } from "@/features/classes/service";
import { listLocations } from "@/features/locations/locations-service";
import { requireProfile } from "@/lib/auth/session";
import { toClientData } from "@/lib/client-data";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { InlineTableSkeleton } from "@/components/skeletons";

async function ClassManagerSection({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; updated?: string; error?: string }>;
}) {
  const [classes, locations, query] = await Promise.all([
    listTrainingClasses(true),
    listLocations(),
    searchParams,
  ]);
  const notice = query.error
    ? "Não foi possível salvar a turma. Confira os dias e horários."
    : query.created
      ? "Turma criada com sucesso."
      : query.updated
        ? "Turma atualizada com sucesso."
        : undefined;

  return (
    <ClassManager
      classes={toClientData(classes)}
      locations={toClientData(locations)}
      notice={notice}
      noticeTone={query.error ? "error" : "success"}
    />
  );
}

export default async function TrainingClassesPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; updated?: string; error?: string }>;
}) {
  const admin = await requireProfile("admin");

  return (
    <PortalShell
      profile={admin}
      title="Turmas"
      subtitle="Horários, locais e a chamada de cada turma."
    >
      <div className="w-full min-w-0">
        <Suspense fallback={<InlineTableSkeleton headers={TRAINING_CLASS_COLUMNS} label="Carregando turmas…" />}>
          <ClassManagerSection searchParams={searchParams} />
        </Suspense>
      </div>
    </PortalShell>
  );
}
