import { isExamParticipantEnrolled } from "@/features/exams/rules";
import type { ExamParticipant } from "@/features/exams/types";
import { csvCell } from "@/features/events/rules/federation-export";

export function beltOrdersCsv(participants: ExamParticipant[], rankLabel: (key: string) => string) {
  const orders = new Map<string, { rank: string; model: string; length: number; reference: string; quantity: number }>();
  for (const participant of participants) {
    const {
      target_rank_key: rank, belt_order_model: model, belt_order_length_cm: length,
      belt_order_supplier_reference: reference, belt_order_confirmed_at: confirmed
    } = participant;
    if (!isExamParticipantEnrolled(participant) || !confirmed || !model || !length || !reference) continue;

    const key = JSON.stringify([rank, model, length, reference]);
    const order = orders.get(key);
    if (order) order.quantity += 1;
    else orders.set(key, { rank, model, length, reference, quantity: 1 });
  }
  const header = ["Graduação pretendida", "Modelo", "Comprimento (cm)", "Referência do fornecedor", "Quantidade"];
  const rows = [...orders.values()].sort((a, b) =>
    rankLabel(a.rank).localeCompare(rankLabel(b.rank), "pt-BR") || a.model.localeCompare(b.model, "pt-BR") || a.length - b.length || a.reference.localeCompare(b.reference, "pt-BR")
  ).map((row) => [rankLabel(row.rank), row.model, row.length, row.reference, row.quantity]);
  return [header, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
}
