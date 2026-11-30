import { Suspense } from "react";
import { OperationToast } from "@/components/shared/operation-toast";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { InlineRowsSkeleton } from "@/components/skeletons";
import { StudentExamsView } from "@/features/exams/components/student-exams-view";
import { getStudentExams } from "@/features/exams/student-exams-service";
import type { Profile } from "@/features/auth/types";
import { requireCapability } from "@/lib/auth/session";
import { toClientData } from "@/lib/client-data";
import { ROUTES } from "@/lib/navigation/routes";

async function StudentExamsContent({ profile, shared }: { profile: Profile; shared?: string }) {
  const exams = await getStudentExams(profile);
  return (
    <StudentExamsView
      hasStudent={Boolean(exams.student)}
      currentRankKey={exams.student?.rank_key}
      upcoming={toClientData(shared ? exams.upcoming.filter(({ event }) => event.$id === shared) : exams.upcoming)}
      past={toClientData(shared ? exams.past.filter(({ event }) => event.$id === shared) : exams.past)}
      showFinancial={exams.showFinancial}
      billingHref={ROUTES.studentBilling}
    />
  );
}

export default async function StudentExamsPage({ searchParams = Promise.resolve({}) }: { searchParams?: Promise<{ invite?: string; compartilhado?: string }> }) {
  const [profile, { invite, compartilhado }] = await Promise.all([requireCapability("student"), searchParams]);

  return (
    <PortalShell
      profile={profile}
      title="Faixa"
      subtitle="Acompanhe seus exames de faixa agendados e os resultados anteriores."
    >
      <div className="w-full min-w-0">
        {invite ? <OperationToast tone={invite === "error" ? "error" : "success"} title={invite === "error" ? "Não foi possível responder ao convite" : invite === "accepted" ? "Participação confirmada" : "Convite recusado"} description={invite === "error" ? "Confira se o convite ainda está disponível. Se precisar, fale com o professor." : undefined} clearParams={["invite"]} /> : null}
        <Suspense fallback={<InlineRowsSkeleton rows={2} label="Carregando exames…" />}>
          <StudentExamsContent profile={profile} shared={compartilhado} />
        </Suspense>
      </div>
    </PortalShell>
  );
}
