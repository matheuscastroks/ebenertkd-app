import "server-only";

import { createHash } from "node:crypto";
import { AppwriteException, ID, Query, type Models } from "node-appwrite";
import { z } from "zod";
import type { Profile } from "@/features/auth/types";
import type { Student } from "./types";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";
import { saoPauloToday } from "@/lib/dates";

type Mission = Models.Row & { title: string; description: string; kind: "training" | "poomsae"; ends_at: string };
type MissionCompletion = Models.Row & { mission_id: string; confirmed_at: string };
const missionInput = z.object({
  title: z.string().trim().min(3).max(128),
  description: z.string().trim().min(3).max(500),
  kind: z.enum(["training", "poomsae"]),
  day: z.iso.date()
});

export async function publishTrainingMission(actor: Profile, formData: FormData) {
  if (actor.role !== "admin") throw new Error("admin_required");
  const { title, description, kind, day } = missionInput.parse({
    title: formData.get("title"), description: formData.get("description"), kind: formData.get("kind"), day: formData.get("day")
  });
  if (day < saoPauloToday()) throw new Error("mission_already_ended");
  const { tables, config } = createAppwriteAdminClient();
  await tables.createRow({
    databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.trainingMissions, rowId: ID.unique(), permissions: [],
    data: { title, description, kind, ends_at: new Date(day + "T23:59:59.999-03:00").toISOString(), created_by_account_id: actor.account_id, created_at: new Date().toISOString() }
  });
}

export async function listOpenTrainingMissions() {
  const { tables, config } = createAppwriteAdminClient();
  const { rows } = await tables.listRows<Mission>({
    databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.trainingMissions,
    queries: [Query.greaterThanEqual("ends_at", new Date().toISOString()), Query.orderAsc("ends_at"), Query.limit(100)]
  });
  return rows;
}

export async function listMissionsForStudent(studentId: string) {
  const { tables, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const tableId = APPWRITE_IDS.tables.trainingMissions;
  const [open, { rows: history }] = await Promise.all([
    listOpenTrainingMissions(),
    tables.listRows<MissionCompletion>({ databaseId, tableId: APPWRITE_IDS.tables.trainingMissionCompletions,
      queries: [Query.equal("student_id", studentId), Query.orderDesc("confirmed_at"), Query.limit(100)] })
  ]);
  const confirmed = new Set(history.map((record) => record.mission_id));
  const openIds = new Set(open.map(({ $id }) => $id));
  const pastIds = [...confirmed].filter((id) => !openIds.has(id));
  let past: Mission[] = [];
  if (pastIds.length) {
    past = (await tables.listRows<Mission>({ databaseId, tableId, queries: [Query.equal("$id", pastIds), Query.limit(pastIds.length)] })).rows;
  }
  return [...open, ...past].map((mission) => ({ ...mission, completed: confirmed.has(mission.$id) }));
}

export async function confirmMissionCompletion(actor: Profile, studentId: string, missionId: string) {
  if (actor.role !== "admin") throw new Error("admin_required");
  const { tables, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const [student, mission] = await Promise.all([
    tables.getRow<Student>({ databaseId, tableId: APPWRITE_IDS.tables.students, rowId: studentId }),
    tables.getRow<Mission>({ databaseId, tableId: APPWRITE_IDS.tables.trainingMissions, rowId: missionId })
  ]);
  const now = new Date().toISOString();
  if (student.status !== "active" || new Date(mission.ends_at) < new Date(now)) throw new Error("mission_unavailable");
  const rowId = createHash("sha256").update(`mission:${missionId}:${studentId}`).digest("hex").slice(0, 36);
  await tables.createRow({
    databaseId, tableId: APPWRITE_IDS.tables.trainingMissionCompletions, rowId, permissions: [],
    data: { mission_id: missionId, student_id: studentId, confirmed_by_account_id: actor.account_id, confirmed_at: now }
  }).catch((error: unknown) => {
    if (!(error instanceof AppwriteException) || error.code !== 409) throw error;
  });
}
