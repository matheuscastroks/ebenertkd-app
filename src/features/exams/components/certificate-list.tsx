import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import type { BeltHistory } from "@/features/exams/types";
import { formatBusinessDateBr } from "@/lib/dates";

export function CertificateList({ certificates }: { certificates: Array<{ record: BeltHistory }> }) {
  return <div className="space-y-3">
    {certificates.length === 0 ? <EmptyState title="Nenhum certificado disponível" description="Os certificados aparecerão após a emissão pelo professor." /> : null}
    {certificates.map(({ record }) => <article key={record.$id} className="space-y-3 rounded-xl bg-card p-5 shadow-xs">
      <h2 className="font-semibold">{record.new_belt_name}</h2>
      <p className="break-words text-sm text-muted-foreground">{record.certificate_name} · Exame de {formatBusinessDateBr(record.achieved_at)}</p>
      <Button asChild variant="outline"><a href={"/api/certificates/" + encodeURIComponent(record.$id)} target="_blank" rel="noreferrer">Abrir certificado em PDF</a></Button>
    </article>)}
  </div>;
}
