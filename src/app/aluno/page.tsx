import { Suspense } from "react";
import { redirect } from "next/navigation";
import { enableGuardianAction } from "@/app/actions/family";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckInSection } from "@/features/classes/components/check-in-section";
import { StudentDashboardDynamic } from "@/features/students/components/student-dashboard";
import { requireProfile } from "@/lib/auth/session";
import { ROUTES } from "@/lib/navigation/routes";

export default async function StudentPage() {
  const profile = await requireProfile();
  if (profile.role === "admin") redirect(ROUTES.admin);
  if (!profile.capabilities.includes("student")) redirect(ROUTES.guardian);
  const minor = profile.role === "minor_student";
  // Única porta de entrada para um adulto virar responsável; quem já é usa "Família" no menu.
  const becomeGuardian = minor || profile.capabilities.includes("guardian") ? null : (
    <form action={enableGuardianAction} className="text-sm text-muted-foreground">
      Tem filhos ou dependentes que treinam?{" "}
      <button type="submit" className="min-h-11 font-medium text-primary underline-offset-4 hover:underline">
        Cadastrar dependentes
      </button>
    </form>
  );
  return (
    <PortalShell profile={profile} title="Início" subtitle="Acompanhe sua turma, seus treinos e sua evolução.">
      <div className="space-y-6">
        {/* Check-in só aparece no dia do treino; carrega à parte para não atrasar o resto. */}
        <Suspense fallback={null}>
          <CheckInSection profile={profile} />
        </Suspense>
        <Suspense
          fallback={
            <div className="space-y-5" aria-busy="true">
              <div className="space-y-4 rounded-xl bg-card p-4 sm:p-6">
                <div className="flex items-center gap-4">
                  <Skeleton className="size-16 shrink-0 rounded-full sm:size-20" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <h2 className="text-xs font-semibold text-muted-foreground">Minha evolução</h2>
                    <Skeleton className="h-7 w-44 max-w-full" />
                    <Skeleton className="h-5 w-24" />
                  </div>
                </div>
                <Skeleton className="h-2.5 w-full" />
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-28 rounded-xl" />
              </div>
            </div>
          }
        >
          <StudentDashboardDynamic profile={profile} minor={minor} footer={becomeGuardian} />
        </Suspense>
      </div>
    </PortalShell>
  );
}
