import "server-only";

import { createHash } from "node:crypto";
import { Query } from "node-appwrite";
import { getPolicy } from "@/features/academy/config-service";
import type { Profile } from "@/features/auth/types";
import type { Enrollment, Student } from "@/features/students/types";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";

export async function generateReferralCode(actor: Profile) {
  if (!actor.capabilities.includes("student") || !(await getPolicy("billing")).referral_reward_enabled) throw new Error("referral_unavailable");
  const { tables, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const tableId = APPWRITE_IDS.tables.students;
  const { rows: [student] } = await tables.listRows<Student>({ databaseId, tableId, queries: [Query.equal("profile_id", actor.$id), Query.limit(1)] });
  if (student?.status !== "active") throw new Error("referral_unavailable");
  if (student.referral_code) return student.referral_code;
  const code = createHash("sha256").update(`student-referral:${student.$id}`).digest("hex").slice(0, 12);
  await tables.updateRow({ databaseId, tableId, rowId: student.$id, data: { referral_code: code } });
  return code;
}

export async function resolveReferrer(code: string, invited: Student) {
  if (!/^[a-f\d]{12}$/.test(code) || !(await getPolicy("billing")).referral_reward_enabled) throw new Error("invalid_referral");
  const { tables, config } = createAppwriteAdminClient();
  const { rows: [referrer] } = await tables.listRows<Student>({
    databaseId: config.databaseId,
    tableId: APPWRITE_IDS.tables.students,
    queries: [Query.equal("referral_code", code), Query.limit(1)]
  });
  if (!referrer || referrer.status !== "active" || referrer.$id === invited.$id) throw new Error("invalid_referral");
  return referrer.$id;
}

export async function confirmReferralTrial(actor: Profile, studentId: string, enrollmentId: string) {
  if (actor.role !== "admin") throw new Error("admin_required");
  const { tables, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const tableId = APPWRITE_IDS.tables.enrollments;
  const enrollment = await tables.getRow<Enrollment>({ databaseId, tableId, rowId: enrollmentId });
  if (enrollment.student_id !== studentId || !enrollment.referrer_student_id || enrollment.referrer_student_id === studentId) {
    throw new Error("invalid_referral");
  }
  if (enrollment.referral_trial_confirmed_at) return;
  await tables.updateRow({ databaseId, tableId, rowId: enrollmentId, data: { referral_trial_confirmed_at: new Date().toISOString() } });
}

export async function countConfirmedReferralTrials(studentId: string) {
  const { tables, config } = createAppwriteAdminClient();
  const result = await tables.listRows({
    databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.enrollments,
    queries: [Query.equal("referrer_student_id", studentId), Query.isNotNull("referral_trial_confirmed_at"), Query.limit(1)]
  });
  return result.total;
}
