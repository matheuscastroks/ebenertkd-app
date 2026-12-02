import { Client, Query, TablesDB, type Models } from "node-appwrite";
import { loadProjectEnv } from "../environment/load";
import { APPWRITE_IDS } from "../../src/lib/appwrite/ids";
import { readServerAppwriteConfig } from "../../src/lib/appwrite/config";
import { saoPauloToday } from "../../src/lib/dates";

type Entry = Models.Row & { entity_id?: string; event_type: string; created_at: string; metadata?: string };
type Journey = { role: string; visits: Date[]; started?: Date; finished?: Date; value?: Date; interactions?: number };
const eventTypes = ["visit", "started", "finished", "student_value", "admin_value", "guardian_value"].map((event) => `onboarding.${event}`);
const dayMs = 86_400_000;
const dayNumber = (date: Date) => Date.parse(saoPauloToday(date)) / dayMs;
const rate = (count: number, total: number) => total ? { count, total, rate: count / total } : { count, total, rate: null };
function distribution(samples: number[]) {
  const sorted = samples.sort((a, b) => a - b);
  if (!sorted.length) return null;
  return { samples: sorted.length, median: sorted[Math.ceil(sorted.length * 0.5) - 1], p90: sorted[Math.ceil(sorted.length * 0.9) - 1] };
}

async function main() {
  loadProjectEnv();
  const config = readServerAppwriteConfig();
  const tables = new TablesDB(new Client().setEndpoint(config.endpoint).setProject(config.projectId).setKey(config.apiKey));
  const excluded = new Set(process.argv.slice(2));
  const journeys = new Map<string, Journey>();
  let cursor: string | undefined;

  do {
    const page = await tables.listRows<Entry>({
      databaseId: config.databaseId,
      tableId: APPWRITE_IDS.tables.auditEvents,
      queries: [Query.equal("event_type", eventTypes), Query.orderAsc("created_at"), Query.limit(100), ...(cursor ? [Query.cursorAfter(cursor)] : [])]
    });
    for (const entry of page.rows) {
      if (!entry.entity_id || excluded.has(entry.entity_id)) continue;
      const date = new Date(entry.created_at);
      const metadata = JSON.parse(entry.metadata ?? "{}") as { role?: string; interactions?: number };
      const journey: Journey = journeys.get(entry.entity_id) ?? { role: metadata.role ?? "unknown", visits: [] };
      if (entry.event_type === "onboarding.visit") journey.visits.push(date);
      if (entry.event_type === "onboarding.started") journey.started ??= date;
      if (entry.event_type === "onboarding.finished") journey.finished ??= date;
      const valueType = journey.role === "admin" || journey.role === "guardian" ? journey.role : "student";
      if (entry.event_type === `onboarding.${valueType}_value` && !journey.value) {
        journey.value = date;
        journey.interactions = metadata.interactions;
      }
      journeys.set(entry.entity_id, journey);
    }
    cursor = page.rows.length === 100 ? page.rows.at(-1)?.$id : undefined;
  } while (cursor);

  const today = dayNumber(new Date());
  const groups = Map.groupBy([...journeys.values()].filter((journey) => journey.visits.length), (journey) => journey.role);
  const report = [...groups].map(([role, group]) => {
    const started = group.filter((journey) => journey.started);
    const eligible = group.filter((journey) => today - dayNumber(journey.visits[0]) > 7);
    const elapsed = group.flatMap((journey) => journey.value
      ? [Math.max(0, journey.value.getTime() - journey.visits[0].getTime()) / 60_000] : []);
    return {
      role,
      profiles: group.length,
      completion: rate(started.filter((journey) => journey.finished && journey.finished >= journey.started!).length, started.length),
      activationD7: rate(eligible.filter((journey) => {
        if (!journey.value) return false;
        const day = dayNumber(journey.value) - dayNumber(journey.visits[0]);
        return day >= 0 && day <= 7;
      }).length, eligible.length),
      minutesToValue: distribution(elapsed),
      interactionsToValue: distribution(group.flatMap(({ interactions }) => interactions === undefined ? [] : [interactions])),
      retention: Object.fromEntries([1, 7, 30].map((day) => {
        const cohort = group.filter((journey) => today - dayNumber(journey.visits[0]) > day);
        const returned = cohort.filter((journey) => journey.visits.some((visit) => dayNumber(visit) - dayNumber(journey.visits[0]) === day));
        return [`D${day}`, rate(returned.length, cohort.length)];
      }))
    };
  });
  console.log(JSON.stringify(report, null, 2));
}

main().catch(() => {
  console.error("Não foi possível gerar o relatório de onboarding.");
  process.exitCode = 1;
});
