import { Suspense } from "react";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { InlineRowsSkeleton } from "@/components/skeletons";
import { listTrainingClasses } from "@/features/classes/service";
import { ComplianceFilters } from "@/features/students/components/compliance-filters";
import { requireProfile } from "@/lib/auth/session";
import { toClientData } from "@/lib/client-data";
import { ComplianceContent, type ComplianceQuery } from "./compliance-content";

type SearchParams = Promise<ComplianceQuery>;

async function ComplianceFiltersLoader() {
  const classes = await listTrainingClasses(true);
  return <ComplianceFilters classes={toClientData(classes)} />;
}

export default async function AdminCompliancePage({ searchParams }: { searchParams: SearchParams }) {
  const [admin, params] = await Promise.all([requireProfile("admin"), searchParams]);

  return (
    <PortalShell profile={admin} title="Alunos" subtitle="Acompanhe os vencimentos e confira os atestados recebidos.">
      <div className="w-full min-w-0 space-y-4">
        <Suspense fallback={null}>
          <ComplianceFiltersLoader />
        </Suspense>

        <Suspense fallback={<InlineRowsSkeleton rows={5} label="Carregando documentos anuais…" />}>
          <ComplianceContent query={{ q: params.q, status: params.status, turma: params.turma }} />
        </Suspense>
      </div>
    </PortalShell>
  );
}
