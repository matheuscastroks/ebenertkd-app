import type { Models, TablesDB } from "node-appwrite";

export function createMonthlyChargeWithReward<T extends Models.Row>(tables: TablesDB, input: {
  databaseId: string;
  tableId: string;
  rowId: string;
  permissions: string[];
  data: Record<string, unknown> & { student_id: string; amount_cents: number; status: string; description: string };
}): Promise<T>;
