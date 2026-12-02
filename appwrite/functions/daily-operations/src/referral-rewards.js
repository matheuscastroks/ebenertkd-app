import { Query } from "node-appwrite";

export async function createMonthlyChargeWithReward(tables, input) {
  const { databaseId, rowId, data } = input;
  const { rows: [reward] } = await tables.listRows({
    databaseId, tableId: "enrollments",
    queries: [
      Query.equal("referrer_student_id", data.student_id),
      Query.equal("referral_reward_status", "available"),
      Query.orderAsc("referral_reward_granted_at"),
      Query.orderAsc("$id"), Query.limit(1)
    ]
  });
  const percent = reward?.referral_reward_percent;
  if (!reward || !Number.isInteger(percent) || percent < 1 || percent > 100 || data.amount_cents <= 0) {
    return tables.createRow(input);
  }
  const transaction = await tables.createTransaction({ ttl: 60 });
  const transactionId = transaction.$id;
  try {
    const current = await tables.getRow({ databaseId, tableId: "enrollments", rowId: reward.$id, transactionId });
    if (current.referral_reward_status !== "available" || current.referral_payment_id !== reward.referral_payment_id) {
      throw new Error("referral_reward_changed");
    }
    const discount = Math.round(data.amount_cents * percent / 100);
    const amount = data.amount_cents - discount;
    const charge = await tables.createRow({
      ...input, rowId, transactionId,
      data: {
        ...data,
        amount_cents: amount,
        status: amount === 0 ? "paid" : data.status,
        description: `${data.description} · ${amount === 0 ? "isenção" : "desconto"} por indicação`,
        adjustment_reason: `Indicação · ${percent}% de desconto`
      }
    });
    await tables.updateRow({
      databaseId, tableId: "enrollments", rowId: reward.$id, transactionId,
      data: { referral_reward_status: "applied", referral_reward_charge_id: rowId }
    });
    await tables.updateTransaction({ transactionId, commit: true });
    return charge;
  } catch (error) {
    await tables.updateTransaction({ transactionId, rollback: true }).catch(() => undefined);
    throw error;
  }
}
