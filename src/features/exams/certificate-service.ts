import "server-only";

import { ID, Query } from "node-appwrite";
import { z } from "zod";
import type { Profile } from "@/features/auth/types";
import { getAcademyIdentity } from "@/features/academy/config-service";
import { canAccessStudent, resolveStudentProfile } from "@/features/students/access";
import type { Student } from "@/features/students/types";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";
import { listAllRows } from "@/lib/appwrite/all-rows";
import { invalidateTags } from "@/lib/cache/invalidate";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { certificateTransition } from "./certificate-rules";
import type { BeltHistory } from "./types";

const inputSchema = z.object({
  historyId: z.string().min(1).max(36),
  name: z.string().trim().min(3).max(128),
  status: z.enum(["verified", "issued", "delivered"])
});

export async function listCertificates(actor: Profile, profileId?: string) {
  const { tables, config } = createAppwriteAdminClient();
  if (actor.role === "admin") {
    const [history, students] = await Promise.all([
      listAllRows<BeltHistory>(APPWRITE_IDS.tables.beltHistory, [Query.orderDesc("achieved_at")]),
      listAllRows<Student>(APPWRITE_IDS.tables.students)
    ]);
    const byId = new Map(students.map(student => [student.$id, student]));
    return history.map(record => ({ record, student: byId.get(record.student_id) }));
  }
  const target = await resolveStudentProfile(actor, profileId);
  const student = (await tables.listRows<Student>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.students,
    queries: [Query.equal("profile_id", [target.$id]), Query.limit(1)] })).rows[0];
  if (!student) return [];
  const history = await listAllRows<BeltHistory>(APPWRITE_IDS.tables.beltHistory, [Query.equal("student_id", [student.$id]), Query.orderDesc("achieved_at")]);
  return history.filter(record => ["issued", "delivered"].includes(record.certificate_status ?? "pending"))
    .map(record => ({ record, student }));
}

export async function updateCertificate(actor: Profile, raw: unknown) {
  if (actor.role !== "admin") throw new Error("admin_required");
  const input = inputSchema.parse(raw);
  const identity = await getAcademyIdentity();
  const { tables, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const transaction = await tables.createTransaction({ ttl: 60 });
  const transactionId = transaction.$id;
  try {
    const record = await tables.getRow<BeltHistory>({ databaseId, tableId: APPWRITE_IDS.tables.beltHistory, rowId: input.historyId, transactionId });
    const status = certificateTransition(record.certificate_status, input.status);
    if (status !== "verified" && record.certificate_name !== input.name) throw new Error("certificate_review_required");
    if (record.certificate_status === status && record.certificate_name === input.name &&
      (status !== "verified" || (record.certificate_academy === identity.display_name && record.certificate_professor === identity.professor_name))) {
      await tables.updateTransaction({ transactionId, rollback: true });
      return;
    }
    const now = new Date().toISOString();
    const verifying = status === "verified";
    if (status === "issued" && record.certificate_status === "verified") {
      const { buildCertificatePdf } = await import("./certificate-pdf");
      await buildCertificatePdf({ ...record, certificate_name: input.name, certificate_issued_at: now });
    }
    await tables.updateRow({ databaseId, tableId: APPWRITE_IDS.tables.beltHistory, rowId: record.$id, transactionId, data: {
      certificate_status: status,
      certificate_name: input.name,
      certificate_revision: verifying ? (record.certificate_revision ?? 0) + 1 : record.certificate_revision,
      certificate_academy: verifying ? identity.display_name : record.certificate_academy,
      certificate_professor: verifying ? identity.professor_name : record.certificate_professor,
      certificate_issued_at: verifying ? null : record.certificate_issued_at ?? now,
      certificate_delivered_at: status === "delivered" ? record.certificate_delivered_at ?? now : null
    } });
    await tables.createRow({ databaseId, tableId: APPWRITE_IDS.tables.auditEvents, rowId: ID.unique(), permissions: [], transactionId,
      data: { actor_account_id: actor.account_id, event_type: "exam.certificate." + status, entity_type: "belt_history", entity_id: record.$id,
        metadata: JSON.stringify({ previous_status: record.certificate_status ?? "pending", revision: verifying ? (record.certificate_revision ?? 0) + 1 : record.certificate_revision }), created_at: now } });
    await tables.updateTransaction({ transactionId, commit: true });
    invalidateTags(CACHE_TAGS.exams(record.student_id), CACHE_TAGS.events);
  } catch (error) {
    await tables.updateTransaction({ transactionId, rollback: true }).catch(() => undefined);
    throw error;
  }
}

export async function loadCertificateForDownload(actor: Profile, historyId: string) {
  const { tables, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const record = await tables.getRow<BeltHistory>({ databaseId, tableId: APPWRITE_IDS.tables.beltHistory, rowId: historyId });
  if (!["issued", "delivered"].includes(record.certificate_status ?? "pending")) throw new Error("certificate_not_issued");
  const student = await tables.getRow<Student>({ databaseId, tableId: APPWRITE_IDS.tables.students, rowId: record.student_id });
  if (!(await canAccessStudent(actor, student.profile_id))) throw new Error("student_access_denied");
  return record;
}
