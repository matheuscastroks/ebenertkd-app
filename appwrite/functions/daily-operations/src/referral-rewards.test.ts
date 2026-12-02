import { describe, expect, it, vi } from "vitest";
import { createMonthlyChargeWithReward } from "./referral-rewards.js";

function fixture(percent: number) {
  const reward = { $id: "reward", referral_reward_status: "available", referral_reward_percent: percent, referral_payment_id: "payment" };
  return {
    listRows: vi.fn().mockResolvedValue({ rows: [reward] }),
    createTransaction: vi.fn().mockResolvedValue({ $id: "transaction" }),
    getRow: vi.fn().mockResolvedValue(reward),
    createRow: vi.fn().mockImplementation(async ({ data }) => data),
    updateRow: vi.fn().mockResolvedValue({}),
    updateTransaction: vi.fn().mockResolvedValue({})
  };
}

const input = {
  databaseId: "academy",
  tableId: "charges",
  rowId: "next-charge",
  permissions: [],
  data: { student_id: "referrer", amount_cents: 15000, status: "pending", description: "Mensalidade 2027-01" }
};

describe("createMonthlyChargeWithReward", () => {
  it.each([[25, 11250, "pending"], [100, 0, "paid"]])("usa %s%% uma vez na nova mensalidade", async (percent, amount, status) => {
    const tables = fixture(percent);
    await expect(createMonthlyChargeWithReward(tables as never, input)).resolves.toMatchObject({ amount_cents: amount, status });
    expect(tables.updateRow).toHaveBeenCalledWith(expect.objectContaining({
      rowId: "reward",
      transactionId: "transaction",
      data: { referral_reward_status: "applied", referral_reward_charge_id: "next-charge" }
    }));
    expect(tables.updateTransaction).toHaveBeenCalledWith({ transactionId: "transaction", commit: true });
  });

  it("preserva o crédito se a mensalidade já existe", async () => {
    const tables = fixture(25);
    tables.createRow.mockRejectedValueOnce({ code: 409 });
    await expect(createMonthlyChargeWithReward(tables as never, input)).rejects.toEqual({ code: 409 });
    expect(tables.updateRow).not.toHaveBeenCalled();
    expect(tables.updateTransaction).toHaveBeenCalledWith({ transactionId: "transaction", rollback: true });
  });
});
