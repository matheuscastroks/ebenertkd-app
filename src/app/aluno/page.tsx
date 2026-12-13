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
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:gap-6" aria-busy="true">
              <div className="min-w-0 space-y-5">
                <Skeleton className="h-6 w-32" />
                <div className="space-y-3 rounded-xl bg-card p-4 sm:p-5">
                  <h2 className="text-sm font-medium text-muted-foreground">Próximo treino</h2>
                  <Skeleton className="h-7 w-56 max-w-full" />
                  <Skeleton className="h-5 w-36 max-w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
              <div className="min-w-0 space-y-5">
                <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-14 shrink-0 rounded-full" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <h2 className="text-xs font-semibold text-muted-foreground">Minha evolução</h2>
                      <Skeleton className="h-6 w-44 max-w-full" />
                      <Skeleton className="h-5 w-24 max-w-full" />
                    </div>
                  </div>
                  <Skeleton className="h-2.5 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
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
