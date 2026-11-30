import { Query } from "node-appwrite";
import { beltNameOf, toPublicRank } from "@/features/academy/belt-rules";
import { getBeltRanks } from "@/features/academy/config-service";
import { writeAuditEvent } from "@/features/auth/service";
import { beltOrdersCsv } from "@/features/exams/belt-order-rules";
import { getExamEvent } from "@/features/exams/service";
import type { ExamParticipant } from "@/features/exams/types";
import { listAllRows } from "@/lib/appwrite/all-rows";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { getCurrentProfile } from "@/lib/auth/session";

export async function GET(_request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") return new Response("Não autorizado", { status: 403 });

  const { eventId } = await params;
  const event = await getExamEvent(eventId).catch(() => null);
  if (!event || event.status === "cancelled") return new Response("Exame não encontrado", { status: 404 });

  const [participants, ranks] = await Promise.all([
    listAllRows<ExamParticipant>(APPWRITE_IDS.tables.examParticipants, [Query.equal("event_id", [eventId])]),
    getBeltRanks()
  ]);
  const publicRanks = ranks.map(toPublicRank);
  const csv = beltOrdersCsv(participants, (rank) => beltNameOf(publicRanks, rank));
  await writeAuditEvent("exam.belt_order_exported", profile.account_id, "event", eventId, {});
  return new Response("\uFEFF" + csv, { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="pedidos-de-faixa.csv"',
    "Cache-Control": "private, no-store"
  } });
}
