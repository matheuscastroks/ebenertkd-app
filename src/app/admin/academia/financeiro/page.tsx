import { Suspense } from "react";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { InlineRowsSkeleton } from "@/components/skeletons";
import { getPolicyForEdit } from "@/features/academy/config-service";
import { AccessPolicyForm } from "@/features/academy/components/access-policy-form";
import { BillingPolicyForm } from "@/features/academy/components/billing-policy-form";
import { PixSettingsForm } from "@/features/academy/components/pix-settings-form";
import { getBillingSettings } from "@/features/billing/settings-service";
import { requireProfile } from "@/lib/auth/session";
import { toClientData } from "@/lib/client-data";
import { ROUTES } from "@/lib/navigation/routes";

async function AcademyFinanceBody() {
  const [billing, access, pix] = await Promise.all([getPolicyForEdit("billing"), getPolicyForEdit("access"), getBillingSettings().catch(() => null)]);
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      <div className="min-w-0">
        <BillingPolicyForm policy={billing.policy} revision={billing.revision} />
      </div>
      <div className="min-w-0 space-y-6">
        <PixSettingsForm settings={toClientData(pix)} />
        <AccessPolicyForm policy={access.policy} revision={access.revision} />
      </div>
    </div>
  );
}

export default async function AdminAcademyFinancePage() {
  const admin = await requireProfile("admin");

  return (
    <PortalShell
      profile={admin}
      back={{ label: "Ajustes", href: ROUTES.adminAcademy }}
      title="Financeiro da academia"
      subtitle="Mensalidade padrão, taxa de matrícula, vencimentos, PIX e a regra de acesso ao aplicativo."
    >
      <div className="w-full space-y-8">
        <Suspense fallback={<InlineRowsSkeleton rows={5} label="Carregando configurações financeiras…" />}>
          <AcademyFinanceBody />
        </Suspense>
      </div>
    </PortalShell>
  );
}
