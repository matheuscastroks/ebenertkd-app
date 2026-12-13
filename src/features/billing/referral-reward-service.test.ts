import { beforeEach, expect, it, vi } from "vitest";
import type { Charge, Payment } from "./types";
import { grantReferralReward, reverseReferralReward } from "./referral-reward-service";

const mocks = vi.hoisted(() => ({ policy: vi.fn(), getRow: vi.fn(), listRows: vi.fn(), updateRow: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/features/academy/config-service", () => ({ getPolicy: mocks.policy }));
vi.mock("@/lib/appwrite/server", () => ({
  createAppwriteAdminClient: () => ({ config: { databaseId: "database" }, tables: mocks })
}));

const charge = { $id: "first-charge", charge_type: "monthly_fee", amount_cents: 15000, enrollment_id: "enrollment" } as Charge;
const payment = { $id: "payment", amount_cents: 15000 } as Payment;
const now = "2026-12-02T15:00:00Z";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.policy.mockResolvedValue({ referral_reward_enabled: true, referral_reward_percent: 25 });
  mocks.getRow.mockResolvedValue({ $id: "enrollment", student_id: "invited", referrer_student_id: "referrer" });
  mocks.listRows.mockResolvedValue({ rows: [charge] });
});

it("registra o percentual vigente ao confirmar o pagamento integral da primeira mensalidade", async () => {
  await grantReferralReward(charge, payment, "transaction", now);
  expect(mocks.updateRow).toHaveBeenCalledWith(expect.objectContaining({
    rowId: "enrollment", transactionId: "transaction", data: {
      referral_payment_id: "payment", referral_reward_percent: 25, referral_reward_granted_at: now, referral_reward_status: "available"
    }
  }));
});

it("ignora mensalidade posterior, pagamento parcial e taxa de matrícula", async () => {
  await grantReferralReward({ ...charge, $id: "later" }, payment, "transaction", now);
  await grantReferralReward(charge, { ...payment, amount_cents: 14999 }, "transaction", now);
  await grantReferralReward({ ...charge, charge_type: "enrollment_fee" }, payment, "transaction", now);
  expect(mocks.updateRow).not.toHaveBeenCalled();
});

it.each([["available", "cancelled", false], ["applied", "review", true]])(
  "atualiza a recompensa %s após estornar o pagamento que a liberou",
  async (previous, next, review) => {
    mocks.getRow.mockResolvedValue({ $id: "enrollment", referral_reward_status: previous, referral_payment_id: "payment" });
    await expect(reverseReferralReward(charge, "different-payment", "transaction")).resolves.toBe(false);
    expect(mocks.updateRow).not.toHaveBeenCalled();
    await expect(reverseReferralReward(charge, payment.$id, "transaction")).resolves.toBe(review);
    expect(mocks.updateRow).toHaveBeenCalledWith(expect.objectContaining({ data: { referral_reward_status: next } }));
  }
);
