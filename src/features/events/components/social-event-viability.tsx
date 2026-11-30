import { updateSocialEventViabilityAction } from "@/app/actions/events";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { StatusBadge } from "@/components/shared/status-badge";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { eventDayKey } from "@/features/events/dates";
import { isEventTerminal } from "@/features/events/rules/status-rules";
import type { socialEventProgress } from "@/features/events/social-event-viability";
import type { Event } from "@/features/events/types";
import { formatBusinessDateBr } from "@/lib/dates";
import { centsToReaisInput, formatBrl } from "@/lib/money";

export function SocialEventViability({ event, progress }: {
  event: Event;
  progress: ReturnType<typeof socialEventProgress>;
}) {
  const { participantsConfirmed, receivedCents, requirementsMet } = progress;
  return (
    <section aria-labelledby="viability-title" className="space-y-4 rounded-xl bg-card p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="viability-title" className="font-semibold">Viabilidade do evento</h2>
        {requirementsMet === null ? null : (
          <StatusBadge tone={requirementsMet ? "success" : "warning"}>
            {requirementsMet ? "Metas atingidas" : "Metas pendentes"}
          </StatusBadge>
        )}
      </div>
      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Pessoas confirmadas</dt>
          <dd className="font-medium tabular-nums">
            {participantsConfirmed}{event.minimum_attendees ? " de " + event.minimum_attendees : ""}
            <span className="block text-xs font-normal text-muted-foreground">Inclui acompanhantes.</span>
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Recebido confirmado</dt>
          <dd className="font-medium tabular-nums">
            {formatBrl(receivedCents)}{event.minimum_raised_cents ? " de " + formatBrl(event.minimum_raised_cents) : ""}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Data de decisão</dt>
          <dd className="font-medium tabular-nums">{event.decision_on ? formatBusinessDateBr(event.decision_on) : "A definir"}</dd>
        </div>
      </dl>

      {!isEventTerminal(event.status) ? (
        <details className="border-t border-border pt-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Configurar metas</summary>
          <form action={updateSocialEventViabilityAction} className="space-y-4 pt-2">
            <input type="hidden" name="event_id" value={event.$id} />
            <p className="text-sm text-muted-foreground">Informe uma meta de pessoas, de arrecadação ou ambas. Deixe os três campos vazios para remover as metas.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="minimum-attendees">Mínimo de pessoas</FieldLabel>
                <Input id="minimum-attendees" type="number" min={1} max={event.capacity ?? undefined} name="minimum_attendees" defaultValue={event.minimum_attendees ?? ""} />
              </Field>
              <Field>
                <FieldLabel htmlFor="minimum-raised">Meta em reais</FieldLabel>
                <Input id="minimum-raised" type="number" min={0.01} step={0.01} name="minimum_raised" defaultValue={centsToReaisInput(event.minimum_raised_cents)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="decision-on">Data de decisão</FieldLabel>
                <Input id="decision-on" type="date" max={eventDayKey(event.starts_at)} name="decision_on" defaultValue={event.decision_on ?? ""} />
              </Field>
            </div>
            <FormSubmitButton pendingLabel="Salvando metas…">Salvar metas</FormSubmitButton>
          </form>
        </details>
      ) : null}
    </section>
  );
}
