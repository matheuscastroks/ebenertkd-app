import "server-only";

import { ID, Query, type Models } from "node-appwrite";
import { z } from "zod";
import type { Profile } from "@/features/auth/types";
import { listAllRows } from "@/lib/appwrite/all-rows";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";

const itemInputSchema = z.object({
  kind: z.enum(["found", "delivery"]),
  description: z.string().trim().min(3).max(255),
  holderName: z.string().trim().max(128).optional()
});
const statusSchema = z.enum(["pending", "delivered"]);

export type AcademyItem = Models.Row & {
  kind: z.infer<typeof itemInputSchema>["kind"];
  description: string;
  holder_name?: string | null;
  status: z.infer<typeof statusSchema>;
  delivered_at?: string | null;
  delivered_by_account_id?: string | null;
  created_by_account_id: string;
  created_at: string;
  updated_at: string;
};

type AppwriteItemStore = Pick<ReturnType<typeof createAppwriteAdminClient>, "tables"> & {
  databaseId: string;
  transactionId: string;
};

async function mutateItem(actor: Profile, write: (store: AppwriteItemStore) => Promise<boolean>) {
  if (actor.role !== "admin") throw new Error("admin_required");
  const { tables, config } = createAppwriteAdminClient();
  const transaction = await tables.createTransaction({ ttl: 60 });
  const transactionId = transaction.$id;
  try {
    const changed = await write({ tables, databaseId: config.databaseId, transactionId });
    await tables.updateTransaction(changed ? { transactionId, commit: true } : { transactionId, rollback: true });
  } catch (error) {
    await tables.updateTransaction({ transactionId, rollback: true }).catch(() => undefined);
    throw error;
  }
}

async function writeItemAudit(
  { tables, databaseId, transactionId }: AppwriteItemStore,
  actor: Profile,
  itemId: string,
  event: "created" | "delivered" | "reopened",
  now: string,
  metadata?: Record<string, unknown>
) {
  await tables.createRow({
    databaseId, tableId: APPWRITE_IDS.tables.auditEvents, rowId: ID.unique(), permissions: [], transactionId,
    data: {
      actor_account_id: actor.account_id,
      event_type: `academy_item.${event}`,
      entity_type: "academy_item",
      entity_id: itemId,
      metadata: metadata ? JSON.stringify(metadata) : undefined,
      created_at: now
    }
  });
}

export async function listAcademyItems(actor: Profile) {
  if (actor.role !== "admin") throw new Error("admin_required");
  const items = await listAllRows<AcademyItem>(APPWRITE_IDS.tables.academyItems, [Query.orderDesc("created_at")]);
  const deliveryAccounts = [...new Set(items.flatMap(item => item.delivered_by_account_id ? [item.delivered_by_account_id] : []))];
  const profiles = deliveryAccounts.length
    ? await listAllRows<Profile>(APPWRITE_IDS.tables.profiles, [Query.equal("account_id", deliveryAccounts), Query.select(["account_id", "full_name"])])
    : [];
  const names = new Map(profiles.map(profile => [profile.account_id, profile.full_name]));
  return items.map(item => ({ ...item, deliveredBy: item.delivered_by_account_id ? names.get(item.delivered_by_account_id) : undefined }));
}

export async function createAcademyItem(actor: Profile, raw: unknown) {
  await mutateItem(actor, async store => {
    const input = itemInputSchema.parse(raw);
    const { tables, databaseId, transactionId } = store;
    const now = new Date().toISOString();
    const item = await tables.createRow<AcademyItem>({
      databaseId, tableId: APPWRITE_IDS.tables.academyItems, rowId: ID.unique(), permissions: [], transactionId,
      data: {
        kind: input.kind, description: input.description, holder_name: input.holderName || null, status: "pending",
        created_by_account_id: actor.account_id, created_at: now, updated_at: now
      }
    });
    await writeItemAudit(store, actor, item.$id, "created", now);
    return true;
  });
}

export async function setAcademyItemStatus(actor: Profile, rawItemId: unknown, rawStatus: unknown) {
  await mutateItem(actor, async store => {
    const itemId = z.string().min(1).max(36).parse(rawItemId);
    const status = statusSchema.parse(rawStatus);
    const { tables, databaseId, transactionId } = store;
    const tableId = APPWRITE_IDS.tables.academyItems;
    const current = await tables.getRow<AcademyItem>({ databaseId, tableId, rowId: itemId, transactionId });
    if (current.status === status) return false;

    const now = new Date().toISOString();
    const delivered = status === "delivered";
    await tables.updateRow({
      databaseId, tableId, rowId: itemId, transactionId,
      data: {
        status, updated_at: now, delivered_at: delivered ? now : null,
        delivered_by_account_id: delivered ? actor.account_id : null
      }
    });
    await writeItemAudit(store, actor, itemId, delivered ? "delivered" : "reopened", now, delivered ? undefined : {
      previous_delivered_at: current.delivered_at,
      previous_delivered_by_account_id: current.delivered_by_account_id
    });
    return true;
  });
}
