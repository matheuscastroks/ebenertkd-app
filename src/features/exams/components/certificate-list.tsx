import { Button } from "@/components/ui/button";
import type { BeltHistory } from "@/features/exams/types";
import { formatBusinessDateBr } from "@/lib/dates";

export function CertificateList({ certificates }: { certificates: Array<{ record: BeltHistory }> }) {
  return <div className="space-y-3">
    {certificates.length === 0 ? <p className="rounded-xl bg-card p-5">Os certificados aparecerão após a emissão pelo professor.</p> : null}
    {certificates.map(({ record }) => <article key={record.$id} className="space-y-2 rounded-xl bg-card p-5">
      <h2 className="font-semibold">{record.new_belt_name}</h2>
      <p className="text-sm">{record.certificate_name} · Exame de {formatBusinessDateBr(record.achieved_at)}</p>
      <Button asChild variant="outline"><a href={"/api/certificates/" + encodeURIComponent(record.$id)} target="_blank" rel="noreferrer">Abrir certificado em PDF</a></Button>
    </article>)}
  </div>;
}
