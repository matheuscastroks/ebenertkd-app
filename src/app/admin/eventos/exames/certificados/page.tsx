import Link from "next/link";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { OperationToast } from "@/components/shared/operation-toast";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireProfile } from "@/lib/auth/session";
import { formatBusinessDateBr, saoPauloToday } from "@/lib/dates";
import { listCertificates } from "@/features/exams/certificate-service";
import { CERTIFICATE_LABELS } from "@/features/exams/certificate-rules";
import { updateCertificateAction } from "@/app/actions/certificates";

export default async function CertificatesPage({ searchParams }: { searchParams: Promise<{ result?: string; event?: string }> }) {
  const [actor, query] = await Promise.all([requireProfile("admin"), searchParams]);
  const rows = await listCertificates(actor);
  const visible = query.event ? rows.filter(({ record }) => record.event_id === query.event) : rows;
  return <PortalShell profile={actor} title="Certificados" subtitle="Confira os dados das graduações, emita o PDF e acompanhe a entrega." back={query.event ? { label: "Exames", href: "/admin/eventos/exames" } : undefined}>
    <div className="space-y-5">
      {query.result ? <OperationToast tone={query.result === "saved" ? "success" : "error"} title={query.result === "saved" ? "Certificado atualizado" : "Não foi possível atualizar"} description={query.result === "font" ? "A fonte do certificado não contém todos os caracteres dos dados informados. Revise o nome de impressão para emitir o PDF." : query.result === "error" ? "Confira os dados e a etapa atual. A emissão exige conferência, e a entrega exige emissão." : undefined} clearParams={["result"]} /> : null}
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline"><Link href={"/admin/eventos/exames/certificados/exportar" + (query.event ? "?event=" + encodeURIComponent(query.event) : "")}>Exportar dados conferidos</Link></Button>
        {query.event ? <Button asChild variant="ghost"><Link href="/admin/eventos/exames/certificados">Todos os exames</Link></Button> : null}
      </div>
      {visible.length === 0 ? <p className="rounded-xl bg-card p-5">Os certificados aparecerão após o registro de aprovações.</p> : null}
      <ul className="grid items-start gap-4 xl:grid-cols-2">
        {visible.map(({ record, student }) => {
          const status = record.certificate_status ?? "pending";
          const issued = status === "issued" || status === "delivered";
          return <li key={record.$id} className="min-w-0 space-y-3 rounded-xl bg-card p-4 shadow-xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="break-words text-lg font-semibold">{student?.full_name ?? record.certificate_name ?? "Aluno"}</h2><StatusBadge tone={status === "delivered" ? "success" : issued ? "info" : "neutral"}>{CERTIFICATE_LABELS[status]}</StatusBadge></div>
            <p className="text-sm text-muted-foreground">{record.new_belt_name} · Exame de {formatBusinessDateBr(record.achieved_at)}</p>
            <form action={updateCertificateAction} className="space-y-3 border-t pt-3">
              <input type="hidden" name="history_id" value={record.$id} />
              <label className="grid gap-1 text-sm">Nome no certificado<Input name="name" required minLength={3} maxLength={128} defaultValue={record.certificate_name ?? student?.full_name ?? ""} /></label>
              <div className="flex flex-wrap gap-2">
                <FormSubmitButton name="status" value="verified" variant={issued ? "ghost" : "outline"}>{issued ? "Corrigir e conferir novamente" : "Conferir dados"}</FormSubmitButton>
                {status === "verified" ? <FormSubmitButton name="status" value="issued">Emitir certificado</FormSubmitButton> : null}
                {status === "issued" ? <FormSubmitButton name="status" value="delivered">Registrar entrega</FormSubmitButton> : null}
                {issued ? <Button asChild variant="outline"><a href={"/api/certificates/" + encodeURIComponent(record.$id)} target="_blank" rel="noreferrer">Abrir PDF</a></Button> : null}
              </div>
              {issued ? <p className="text-xs text-muted-foreground">Corrigir os dados abre uma nova revisão para conferência e emissão.</p> : null}
            </form>
            {record.certificate_issued_at ? <p className="text-sm text-muted-foreground">Emitido em {(record.certificate_issued_at ? formatBusinessDateBr(saoPauloToday(new Date(record.certificate_issued_at))) : '—')}{record.certificate_delivered_at ? " · Entregue em " + (record.certificate_delivered_at ? formatBusinessDateBr(saoPauloToday(new Date(record.certificate_delivered_at))) : '—') : ""}</p> : null}
          </li>;
        })}
      </ul>
    </div>
  </PortalShell>;
}
