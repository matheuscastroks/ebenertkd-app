import { requireProfile } from "@/lib/auth/session";
import { listCertificates } from "@/features/exams/certificate-service";
import { CERTIFICATE_LABELS } from "@/features/exams/certificate-rules";
import { csvCell } from "@/features/events/rules/federation-export";
import { formatBusinessDateBr, saoPauloToday } from "@/lib/dates";

export async function GET(request: Request) {
  const actor = await requireProfile("admin");
  const eventId = new URL(request.url).searchParams.get("event");
  const rows = (await listCertificates(actor)).filter(({ record }) => record.certificate_status && record.certificate_status !== "pending" && (!eventId || record.event_id === eventId));
  const csv = [
    ["Registro", "Nome", "Graduação", "Data do exame", "Situação", "Revisão", "Emissão", "Entrega"],
    ...rows.map(({ record }) => [record.$id, record.certificate_name, record.new_belt_name, formatBusinessDateBr(record.achieved_at), CERTIFICATE_LABELS[record.certificate_status!], record.certificate_revision,
      (record.certificate_issued_at ? formatBusinessDateBr(saoPauloToday(new Date(record.certificate_issued_at))) : '—'), (record.certificate_delivered_at ? formatBusinessDateBr(saoPauloToday(new Date(record.certificate_delivered_at))) : '—')])
  ].map(row => row.map(csvCell).join(";")).join("\r\n");
  return new Response("\uFEFF" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=certificados.csv", "Cache-Control": "private, no-store" } });
}
