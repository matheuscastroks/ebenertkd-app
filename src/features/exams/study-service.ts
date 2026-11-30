import "server-only";

import { z } from "zod";
import type { Profile } from "@/features/auth/types";
import type { Event } from "@/features/events/types";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";

const publishStudySchema = z.object({
  eventId: z.string().min(1).max(36),
  guidance: z.string().trim().min(1).max(4000),
  revision: z.coerce.number().int().min(0)
});

export async function publishExamStudy(actor: Profile, raw: unknown) {
  if (actor.role !== "admin") throw new Error("admin_required");
  const { eventId, guidance, revision } = publishStudySchema.parse(raw);
  const { tables, config: { databaseId } } = createAppwriteAdminClient();
  const tableId = APPWRITE_IDS.tables.events;
  const transaction = await tables.createTransaction({ ttl: 60 });
  const transactionId = transaction.$id;
  try {
    const event = await tables.getRow<Event>({ databaseId, tableId, rowId: eventId, transactionId });
    if (event.event_type !== "belt_exam") throw new Error("event_not_found");
    if (event.status === "completed" || event.status === "cancelled") throw new Error("exam_event_closed");
    if ((event.exam_study_revision ?? 0) !== revision) throw new Error("exam_study_conflict");
    if (event.exam_study_guidance !== guidance) {
      const publishedAt = new Date().toISOString();
      await tables.updateRow({ databaseId, tableId, rowId: eventId, transactionId, data: {
        exam_study_guidance: guidance,
        exam_study_revision: revision + 1,
        exam_study_published_at: publishedAt,
        updated_at: publishedAt
      } });
    }
    await tables.updateTransaction({ transactionId, commit: true });
  } catch (error) {
    await tables.updateTransaction({ transactionId, rollback: true }).catch(() => undefined);
    throw error;
  }
}
