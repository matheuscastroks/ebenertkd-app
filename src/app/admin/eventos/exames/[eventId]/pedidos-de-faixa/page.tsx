import { ReviewBeltOrderForm } from "@/features/exams/components/review-belt-order-form";
import { notFound } from "next/navigation";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { OperationToast } from "@/components/shared/operation-toast";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { isExamParticipantEnrolled } from "@/features/exams/rules";
import { getExamEventBundle } from "@/features/exams/service";
import { BeltBadge } from "@/features/students/components/belt-badge";
import { requireProfile } from "@/lib/auth/session";
import { adminExamPath } from "@/lib/navigation/routes";

export default async function ExamBeltOrdersPage({ params, searchParams }: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ order?: string }>;
}) {
  const [admin, { eventId }, { order }] = await Promise.all([requireProfile("admin"), params, searchParams]);
  const bundle = await getExamEventBundle(eventId).catch(() => notFound());
  const rows = bundle.participants.filter(({ participant }) => isExamParticipantEnrolled(participant));
  const confirmedCount = rows.filter(({ participant }) => participant.belt_order_confirmed_at).length;
  const closed = bundle.event.status === "cancelled";
  const back = adminExamPath(eventId);

  return (
    <PortalShell profile={admin} back={{ label: bundle.event.name, href: back }} title="Pedidos de faixa"
      subtitle="Confira os tamanhos e acrescente a referência do fornecedor, se houver.">
      <div className="space-y-4">
        {order === "saved" ? <OperationToast tone="success" title="Pedido atualizado" clearParams={["order"]} /> : null}
        {order === "error" ? <OperationToast tone="error" title="Não foi possível salvar o pedido" description="Confira os dados atuais e a referência do fornecedor." clearParams={["order"]} /> : null}
        {confirmedCount && !closed ? (
          <Button asChild variant="outline">
            <a href={back + "/pedidos-de-faixa/exportar"} download>Exportar pedidos conferidos ({confirmedCount})</a>
          </Button>
        ) : null}
        {rows.length === 0 ? <p className="rounded-xl bg-card p-4 text-sm text-muted-foreground">Os pedidos aparecem quando há participantes inscritos no exame.</p> : (
          <ul className="divide-y divide-border rounded-xl bg-card">
            {rows.map(({ participant, student }) => {
              const confirmed = Boolean(participant.belt_order_confirmed_at);
              const submitted = Boolean(participant.belt_order_submitted_at);
              return (
                <li key={participant.$id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong>{student?.full_name}</strong>
                    <BeltBadge rankKey={participant.target_rank_key} size="sm" />
                    <StatusBadge tone={confirmed ? "success" : submitted ? "info" : "neutral"}>
                      {confirmed ? "Conferido" : submitted ? "Aguardando conferência" : "Aguardando aluno ou responsável"}
                    </StatusBadge>
                  </div>
                  {submitted ? <p className="text-sm text-muted-foreground">{participant.belt_order_model} · {participant.belt_order_length_cm} cm</p> : null}
                  {submitted && !closed ? (
                    <ReviewBeltOrderForm participant={{
                      $id: participant.$id,
                      event_id: participant.event_id,
                      belt_order_submitted_at: participant.belt_order_submitted_at,
                      belt_order_confirmed_at: participant.belt_order_confirmed_at,
                      belt_order_supplier_reference: participant.belt_order_supplier_reference
                    }} profileId={student?.profile_id} />
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </PortalShell>
  );
}
