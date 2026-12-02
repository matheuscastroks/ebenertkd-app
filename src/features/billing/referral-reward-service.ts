import "server-only";

import { Query } from "node-appwrite";
import { getPolicy } from "@/features/academy/config-service";
import type { Charge, Payment } from "@/features/billing/types";
import type { Enrollment } from "@/features/students/types";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";

export async function grantReferralReward(charge: Charge, payment: Payment, transactionId: string, now: string) {
  if (charge.charge_type !== "monthly_fee" || charge.amount_cents <= 0 || payment.amount_cents < charge.amount_cents) return;
  const policy = await getPolicy("billing");
  if (!policy.referral_reward_enabled) return;

  const { tables, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const tableId = APPWRITE_IDS.tables.enrollments;
  const enrollment = await tables.getRow<Enrollment>({ databaseId, tableId, rowId: charge.enrollment_id, transactionId });
  if (!enrollment.referrer_student_id || enrollment.referrer_student_id === enrollment.student_id ||
    (enrollment.referral_reward_status && enrollment.referral_reward_status !== "cancelled")) return;

  const first = await tables.listRows<Charge>({
    databaseId, tableId: APPWRITE_IDS.tables.charges, transactionId,
    queries: [Query.equal("enrollment_id", charge.enrollment_id), Query.equal("charge_type", "monthly_fee"),
      Query.orderAsc("competence"), Query.orderAsc("$createdAt"), Query.limit(1)]
  });
  if (first.rows[0]?.$id !== charge.$id) return;
  await tables.updateRow({
    databaseId, tableId, rowId: enrollment.$id, transactionId,
    data: {
      referral_payment_id: payment.$id,
      referral_reward_percent: policy.referral_reward_percent,
      referral_reward_granted_at: now,
      referral_reward_status: "available"
    }
  });
}

export async function reverseReferralReward(charge: Charge, paymentId: string, transactionId: string) {
  if (charge.charge_type !== "monthly_fee") return false;
  const { tables, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const tableId = APPWRITE_IDS.tables.enrollments;
  const enrollment = await tables.getRow<Enrollment>({ databaseId, tableId, rowId: charge.enrollment_id, transactionId });
  if (enrollment.referral_payment_id !== paymentId) return false;
  const status = enrollment.referral_reward_status;
  if (status !== "available" && status !== "applied") return false;
  await tables.updateRow({
    databaseId, tableId, rowId: enrollment.$id, transactionId,
    data: { referral_reward_status: status === "available" ? "cancelled" : "review" }
  });
  return status === "applied";
}
