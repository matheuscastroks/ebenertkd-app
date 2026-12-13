import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DEFAULT_COMPLIANCE_POLICY } from "@/features/academy/defaults";
import { CompliancePolicyForm } from "./compliance-policy-form";

vi.mock("@/app/actions/academy-settings", () => ({
  previewComplianceImpactAction: vi.fn(),
  saveCompliancePolicyAction: vi.fn()
}));
vi.mock("./use-config-save", () => ({
  useConfigSave: () => ({ revision: 1, save: vi.fn(), fieldErrors: {} })
}));
vi.mock("@/features/billing/components/consequence-dialog", () => ({
  ConsequenceDialog: () => null
}));

it("envia uma única lista de dias, incluindo o valor em digitação e o dia zero", async () => {
  const user = userEvent.setup();
  const { container } = render(
    <TooltipProvider>
      <CompliancePolicyForm policy={DEFAULT_COMPLIANCE_POLICY} revision={1} />
    </TooltipProvider>
  );
  const values = () => new FormData(container.querySelector("form")!).getAll("parq_reminder_days");
  const input = screen.getByLabelText("Lembretes do PAR-Q (dias antes)");
  await user.click(screen.getByLabelText("Remover lembrete de 7 dias"));
  expect(values()).toEqual(["30, 0"]);
  await user.type(input, "14");
  expect(values()).toEqual(["30, 0, 14"]);
  await user.tab();
  expect(values()).toEqual(["30, 0, 14"]);
  await user.click(screen.getByLabelText("Limpar tudo"));
  expect(values()).toEqual([""]);
});
