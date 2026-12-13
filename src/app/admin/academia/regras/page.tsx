import { Suspense } from "react";
import Link from "next/link";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { InlineRowsSkeleton } from "@/components/skeletons";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CompliancePolicyForm } from "@/features/academy/components/compliance-policy-form";
import { GamificationPolicyForm } from "@/features/academy/components/gamification-policy-form";
import { NotificationsPolicyForm } from "@/features/academy/components/notifications-policy-form";
import { RetentionPolicyForm } from "@/features/academy/components/retention-policy-form";
import { getPolicyForEdit } from "@/features/academy/config-service";
import { requireProfile } from "@/lib/auth/session";
import { ROUTES } from "@/lib/navigation/routes";
import { TrainingMissionSettings } from "@/features/students/components/training-missions";

async function RulesTabsLoader({ missionTab, missionStatus }: { missionTab: boolean; missionStatus?: string }) {
  const [retention, compliance, notifications, gamification] = await Promise.all([
    getPolicyForEdit("retention"),
    getPolicyForEdit("compliance"),
    getPolicyForEdit("notifications"),
    getPolicyForEdit("gamification"),
  ]);

  return (
    <Tabs defaultValue={missionTab ? "missoes" : "retention"} className="gap-6">
      <TabsList className="h-auto w-full flex-wrap justify-start sm:w-fit">
        <TabsTrigger value="retention" className="min-h-11">Retenção</TabsTrigger>
        <TabsTrigger value="compliance" className="min-h-11">Documentos</TabsTrigger>
        <TabsTrigger value="notifications" className="min-h-11">Lembretes</TabsTrigger>
        <TabsTrigger value="gamification" className="min-h-11">Conquistas</TabsTrigger>
        <TabsTrigger value="missoes" className="min-h-11">Missões</TabsTrigger>
      </TabsList>
      <TabsContent value="retention">
        <RetentionPolicyForm policy={retention.policy} revision={retention.revision} />
      </TabsContent>
      <TabsContent value="compliance">
        <CompliancePolicyForm policy={compliance.policy} revision={compliance.revision} />
      </TabsContent>
      <TabsContent value="notifications">
        <NotificationsPolicyForm policy={notifications.policy} revision={notifications.revision} />
      </TabsContent>
      <TabsContent value="gamification">
        <GamificationPolicyForm policy={gamification.policy} revision={gamification.revision} />
      </TabsContent>
      <TabsContent value="missoes">
        <Suspense fallback={<InlineRowsSkeleton rows={2} label="Carregando missões…" />}>
          <TrainingMissionSettings status={missionStatus} />
        </Suspense>
      </TabsContent>
    </Tabs>
  );
}

export default async function AdminAcademyRulesPage({ searchParams }: { searchParams: Promise<{ aba?: string; missao?: string }> }) {
  const [admin, query] = await Promise.all([requireProfile("admin"), searchParams]);

  return (
    <PortalShell
      profile={admin}
      back={{ label: "Ajustes", href: ROUTES.adminAcademy }}
      title="Regras operacionais"
      subtitle="Frequência, atestado e PAR-Q, lembretes de pagamento e conquistas dos alunos."
    >
      <div className="w-full min-w-0 space-y-6">
        <Suspense fallback={<InlineRowsSkeleton rows={4} label="Carregando regras operacionais…" />}>
          <RulesTabsLoader missionTab={query.aba === "missoes"} missionStatus={query.missao} />
        </Suspense>
        <p className="text-sm text-muted-foreground">
          O bloqueio do aplicativo por mensalidade em atraso continua em{" "}
          <Link href={ROUTES.adminAcademyFinance} className="relative inline-block leading-6 font-medium text-foreground underline underline-offset-4 after:absolute after:-inset-x-1 after:-inset-y-2.5">Financeiro</Link>.
        </p>
      </div>
    </PortalShell>
  );
}
