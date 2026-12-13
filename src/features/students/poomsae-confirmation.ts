import "server-only";

import { createHash } from "node:crypto";
import { AppwriteException, Query } from "node-appwrite";
import { isRankKey, RANK_KEYS, type RankKey } from "@/features/academy/ranks";
import type { Profile } from "@/features/auth/types";
import type { Student } from "@/features/students/types";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";

const eventType = "student.poomsae.confirmed";
const confirmationId = (studentId: string, rank: RankKey) =>
  createHash("sha256").update(`${eventType}:${studentId}:${rank}`).digest("hex").slice(0, 36);

export async function confirmCurrentPoomsae(actor: Profile, studentId: string, expectedRank: string) {
  if (actor.role !== "admin" || !isRankKey(expectedRank)) throw new Error("invalid_poomsae_confirmation");
  const { tables, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const student = await tables.getRow<Student>({ databaseId, tableId: APPWRITE_IDS.tables.students, rowId: studentId });
  if (student.status !== "active" || student.rank_key !== expectedRank) throw new Error("student_rank_changed");
  await tables.createRow({
    databaseId, tableId: APPWRITE_IDS.tables.auditEvents, rowId: confirmationId(studentId, expectedRank), permissions: [],
    data: {
      actor_account_id: actor.account_id, event_type: eventType, entity_type: "student", entity_id: studentId,
      metadata: JSON.stringify({ rank_key: expectedRank }), created_at: new Date().toISOString()
    }
  }).catch((error: unknown) => {
    if (!(error instanceof AppwriteException) || error.code !== 409) throw error;
  });
}

export async function listConfirmedPoomsaeRanks(studentId: string) {
  const { tables, config } = createAppwriteAdminClient();
  const ids = RANK_KEYS.map((rank) => confirmationId(studentId, rank));
  const { rows } = await tables.listRows({
    databaseId: config.databaseId,
    tableId: APPWRITE_IDS.tables.auditEvents,
    queries: [Query.equal("$id", ids), Query.limit(ids.length)]
  });
  const confirmed = new Set(rows.map((row) => row.$id));
  return RANK_KEYS.filter((rank) => confirmed.has(confirmationId(studentId, rank)));
}
