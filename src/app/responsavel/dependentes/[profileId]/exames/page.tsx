import { dependentSegments } from "@/features/families/paths";
import { ROUTES } from "@/lib/navigation/routes";
import { DependentContext } from "@/features/families/components/dependent-context";
import { Suspense } from "react";
import { OperationToast } from "@/components/shared/operation-toast";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { InlineRowsSkeleton } from "@/components/skeletons";
import { StudentExamsView } from "@/features/exams/components/student-exams-view";
import { getStudentExams } from "@/features/exams/student-exams-service";
import type { Profile } from "@/features/auth/types";
import { requireCapability } from "@/lib/auth/session";
import { toClientData } from "@/lib/client-data";
import { guardianBillingPath } from "@/lib/navigation/routes";

async function DependentExamsContent({ guardian, profileId, shared }: { guardian: Profile; profileId: string; shared?: string }) {
  const exams = await getStudentExams(guardian, profileId);
  return (
    <StudentExamsView
      hasStudent={Boolean(exams.student)}
      currentRankKey={exams.student?.rank_key}
      upcoming={toClientData(shared ? exams.upcoming.filter(({ event }) => event.$id === shared) : exams.upcoming)}
      past={toClientData(shared ? exams.past.filter(({ event }) => event.$id === shared) : exams.past)}
      showFinancial={exams.showFinancial}
      billingHref={guardianBillingPath(profileId)}
      responseProfileId={profileId}
    />
  );
}

export default async function DependentExamsPage({ params, searchParams }: { params: Promise<{ profileId: string }>; searchParams: Promise<{ invite?: string; compartilhado?: string }> }) {
  const [guardian, { profileId }, { invite, compartilhado }] = await Promise.all([requireCapability("guardian"), params, searchParams]);

  return (
    <PortalShell
      profile={guardian} back={{ label: "Família", href: ROUTES.guardian }} segments={dependentSegments(profileId)}
      title="Exames"
      subtitle="Exames marcados, taxa de cada um e resultados anteriores."
    >
      {invite ? <OperationToast tone={invite === "error" ? "error" : "success"} title={invite === "error" ? "Não foi possível responder ao convite" : invite === "accepted" ? "Participação confirmada" : "Convite recusado"} description={invite === "error" ? "Confira se o convite ainda está disponível. Se precisar, fale com o professor." : undefined} clearParams={["invite"]} /> : null}
      <DependentContext guardian={guardian} profileId={profileId} section="exames" />
      <Suspense fallback={<InlineRowsSkeleton rows={2} label="Carregando exames…" />}>
        <DependentExamsContent guardian={guardian} profileId={profileId} shared={compartilhado} />
      </Suspense>
    </PortalShell>
  );
}
