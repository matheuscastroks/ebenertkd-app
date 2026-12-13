import { EventCountdown } from "@/features/events/components/event-countdown";
import Link from "next/link";
import { EVENT_ALBUM_REGISTRATION_STATUSES } from "@/features/events/event-media-rules";
import { eventAlbumPath, guardianEventPath, studentEventPath } from "@/lib/navigation/routes";
import { AppIllustration } from "@/components/shared/app-illustration";
import { eventIllustration } from "@/components/shared/illustration-catalog";
import { confirmInterestAction } from "@/app/actions/events";
import { Calendar, ChevronRight, Clock, MapPin } from "@/components/ui/icons";
import { ReadableDate } from "@/components/shared/readable-date";
import { PersonAvatar } from "@/components/shared/avatar-group";
import { EmptyState } from "@/components/shared/empty-state";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatEventTime } from "@/features/events/dates";
import { CancelRegistrationDialog } from "@/features/events/components/cancel-registration-dialog";
import { ChampionshipEntryDetails, StudentDeadlineList } from "@/features/events/components/championship-entry-details";
import { ChampionshipRegisterDialog } from "@/features/events/components/championship-register-dialog";
import { GuestRegisterDialog, RegisterDialog } from "@/features/events/components/register-dialog";
import { RegistrationStatusBadge } from "@/features/events/components/status-badges";
import { isRegistrationOpen } from "@/features/events/rules/status-rules";
import type { StudentEventEntry, StudentOpenEvent } from "@/features/events/student-events-service";
import { examFeeLabels, examFeeTones } from "@/features/exams/labels";
import { formatBrl } from "@/lib/money";
import { EVENT_TYPE_LABEL } from "@/features/events/labels";
import { sharedPath } from "@/lib/navigation/shared-links";
import { CopySharedLink } from "@/components/shared/copy-shared-link";
import { IllustratedCard } from "@/components/shared/illustrated-card";

export type EventsViewer = { kind: "self" } | { kind: "guardian"; dependentName: string } | { kind: "minor" };

type EventViewerContext = {
  studentProfileId: string;
  returnTo: string;
  billingHref: string;
  /** Cadastro do aluno (para completar o sexo antes de competir). */
  enrollmentHref?: string;
  showFinancial: boolean;
  viewer: EventsViewer;
};

type EventRegistrationLists = {
  upcoming: StudentEventEntry[];
  past: StudentEventEntry[];
};

type StudentEventsViewProps = EventViewerContext & EventRegistrationLists & {
  hasStudent: boolean;
  examsHref: string;
  open: StudentOpenEvent[];
};

function priceText(item: StudentOpenEvent) {
  const prices = item.options.map((entry) => entry.option.price_cents + (entry.option.federation_fee_cents ?? 0));
  if (!prices.length) return null;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (max === 0) return "Gratuito";
  return min === max ? formatBrl(min) : `a partir de ${formatBrl(min)}`;
}

function When({ startsAt }: { startsAt: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium"><div className="inline-flex items-center gap-2"><Calendar className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><ReadableDate value={startsAt} /></div><div className="inline-flex items-center gap-2 tabular-nums"><Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />{formatEventTime(startsAt)}</div></div>
  );
}

function eventPath(eventId: string, props: EventViewerContext) {
  return props.viewer.kind === "guardian"
    ? guardianEventPath(props.studentProfileId, eventId)
    : studentEventPath(eventId);
}

function EventDateAndPlace({ event }: { event: StudentOpenEvent["event"] }) {
  return (
    <div className="space-y-1.5 text-sm text-muted-foreground [overflow-wrap:anywhere]">
      <When startsAt={event.starts_at} />
      <EventCountdown startsAt={event.starts_at} status={event.status} eventType={event.event_type} />
      <p>{event.location_text || "Local a confirmar"}</p>
    </div>
  );
}

function OpenEventCard({ item, props }: { item: StudentOpenEvent; props: EventViewerContext }) {
  const { event } = item;
  const price = props.showFinancial ? priceText(item) : null;
  const titleId = `event-title-${event.$id}`;

  return (
    <li className="min-w-0">
      <Link
        href={eventPath(event.$id, props)}
        aria-labelledby={titleId}
        className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <IllustratedCard illustration={eventIllustration(event.event_type)}>
          <div className="flex items-start justify-between gap-2">
            <h3 id={titleId} className="text-base font-semibold leading-snug text-foreground underline-offset-4 group-hover:underline">{event.title}</h3>
            <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
          </div>
          <EventDateAndPlace event={event} />
          {price ? <p className="text-sm font-medium tabular-nums">{price}</p> : null}
        </IllustratedCard>
      </Link>
    </li>
  );
}

function EventParticipation({ item, props }: { item: StudentOpenEvent; props: EventViewerContext }) {
  const { event, options, registrationState } = item;
  const price = props.showFinancial ? priceText(item) : null;
  const championship = event.event_type === "championship";
  const allMine = options.length > 0 && options.every((entry) => entry.mine);
  const guestsAllowed = event.audience !== "students" && props.viewer.kind !== "minor" && !championship;
  const ineligible = registrationState === "open" ? options.filter((entry) => !entry.eligible) : [];
  const seats = item.seatsLeft == null ? "Vagas ilimitadas" : item.seatsLeft === 0
    ? "Lotado (lista de espera)"
    : `${item.seatsLeft} ${item.seatsLeft === 1 ? "vaga restante" : "vagas restantes"}`;

  return (
    <aside aria-labelledby="event-participation" className="space-y-4 rounded-xl bg-card p-5 shadow-elevation-1 lg:sticky lg:top-6 lg:self-start">
      <div className="space-y-1">
        <h3 id="event-participation" className="text-base font-semibold">Participação</h3>
        {price ? <p className="text-xl font-semibold tabular-nums">{price}</p> : null}
        {!championship ? <p className="text-sm text-muted-foreground">{seats}</p> : null}
      </div>
      {ineligible.length > 0 ? (
        <section aria-label="Condições para participar" className="space-y-1 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Condições para participar</p>
          <ul className="space-y-1">
            {ineligible.map(({ option, reasons }) => (
              <li key={option.$id}>
                {options.length > 1 ? <span className="font-medium">{option.label}: </span> : null}
                {reasons.join("; ").replace(/^./u, (letter) => letter.toUpperCase())}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {registrationState === "open" ? (
          <>
            {allMine ? (
              <StatusBadge tone="success">Você já está inscrito</StatusBadge>
            ) : championship ? (
              <ChampionshipRegisterDialog item={item} studentProfileId={props.studentProfileId} returnTo={props.returnTo} who={props.viewer} showFinancial={props.showFinancial} profileHref={props.enrollmentHref} />
            ) : (
              <RegisterDialog item={item} studentProfileId={props.studentProfileId} returnTo={props.returnTo} who={props.viewer} showFinancial={props.showFinancial} />
            )}
            {guestsAllowed ? <GuestRegisterDialog item={item} returnTo={props.returnTo} /> : null}
          </>
        ) : (
          <StatusBadge tone="warning">{registrationState === "closed" ? "Inscrições encerradas" : "Inscrições ainda não abertas"}</StatusBadge>
        )}
      </div>
      <CopySharedLink path={sharedPath("evento", event.$id)} label="Copiar link do evento" />
    </aside>
  );
}

export function StudentEventDetails({ event, item, props }: { event: StudentOpenEvent["event"]; item?: StudentOpenEvent; props: EventViewerContext & EventRegistrationLists }) {
  const people = item?.confirmedStudents ?? [];
  return (
    <div className="space-y-8">
      <div className={item ? "grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,21rem)]" : "max-w-3xl"}>
        <div className="min-w-0 space-y-6">
          <div className="flex items-start gap-4 sm:gap-5">
            <AppIllustration name={eventIllustration(event.event_type)} context="event" />
            <div className="min-w-0 space-y-2">
              <p className="text-sm font-medium text-muted-foreground">{EVENT_TYPE_LABEL[event.event_type]}</p>
              <h2 className="text-2xl font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-3xl">{event.title}</h2>
              <EventDateAndPlace event={event} />
            </div>
          </div>
          {event.description ? <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{event.description}</p> : null}
          {event.event_type === "championship" ? (
            <section aria-label="Informações do campeonato" className="space-y-2 text-sm text-muted-foreground">
              <p>{event.organizer_name ? `Organização: ${event.organizer_name}` : "A academia monta a equipe e envia à federação"}</p>
              {item?.deadlines ? <StudentDeadlineList deadlines={item.deadlines} /> : null}
            </section>
          ) : null}
        </div>
        {item ? <EventParticipation item={item} props={props} /> : null}
      </div>

      {item ? (
        <section aria-labelledby="event-confirmations" className="space-y-3 border-t border-border pt-5">
          <h3 id="event-confirmations" className="text-base font-semibold">Alunos confirmados{people.length ? ` (${people.length})` : ""}</h3>
          {people.length ? (
            <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
              {people.map((person) => (
                <li key={person.studentId} className="flex min-w-0 items-center gap-2.5 py-1.5 text-sm">
                  <PersonAvatar name={person.name} imageUrl={person.imageUrl} sex={person.sex} size="sm" />
                  <span className="[overflow-wrap:anywhere]">{person.name}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted-foreground">Nenhum aluno confirmado ainda.</p>}
        </section>
      ) : null}

      {props.upcoming.length > 0 || props.past.length > 0 ? (
        <section aria-labelledby="event-registration-summary" className="space-y-3 border-t border-border pt-5">
          <h3 id="event-registration-summary" className="text-base font-semibold">Minhas inscrições</h3>
          <ul className="divide-y divide-border rounded-xl bg-card">
            {props.upcoming.map((entry) => <RegistrationRow key={entry.registration.$id} entry={entry} props={props} canCancel />)}
            {props.past.map((entry) => <RegistrationRow key={entry.registration.$id} entry={entry} props={props} canCancel={false} />)}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function RegistrationRow({ entry, props, canCancel }: { entry: StudentEventEntry; props: EventViewerContext; canCancel: boolean }) {
  const { registration, event, option, charge, federationCharge } = entry;
  const championship = event.event_type === "championship";
  const paid = [charge, federationCharge].some((item) => item && !["pending", "overdue", "cancelled"].includes(item.status));
  const confirmInterest = props.viewer.kind === "guardian" && registration.status === "interested" && !championship;
  const cancellable = canCancel && ["interested", "pending_approval", "confirmed", "waitlisted"].includes(registration.status) && isRegistrationOpen(event) && !paid && (props.viewer.kind !== "minor" || registration.status === "interested");
  return (
    <li className="space-y-3 px-4 py-4 sm:px-5">
    <div className="grid items-start gap-x-5 gap-y-3 md:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0 space-y-2 [overflow-wrap:anywhere]">
        <h3 className="text-base font-semibold leading-snug text-foreground">{event.title}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <RegistrationStatusBadge status={registration.status} />
          {registration.status === "waitlisted" && registration.waitlist_position ? <StatusBadge tone="neutral">{registration.waitlist_position}º na fila</StatusBadge> : null}
        </div>
        {option?.label || registration.companions > 0 ? <p className="text-sm text-muted-foreground">
          {option?.label}
          {registration.companions > 0 ? `${option?.label ? " · " : ""}+${registration.companions} acompanhante${registration.companions > 1 ? "s" : ""}` : ""}
        </p> : null}
      </div>
      <div className="min-w-0 space-y-1.5 text-sm text-muted-foreground [overflow-wrap:anywhere] md:row-start-2">
        <When startsAt={event.starts_at} />
      <EventCountdown startsAt={event.starts_at} status={event.status} eventType={event.event_type} />
        {event.location_text ? <div className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{event.location_text}</div> : null}
      </div>
      <div className="min-w-0 space-y-2 empty:hidden md:col-span-2">
        {props.showFinancial
          ? [
              { label: championship ? "Academia" : "", charge },
              { label: "Federação", charge: federationCharge }
            ].map((line) =>
              line.charge ? (
                <p key={line.label || "charge"} className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  {line.label ? `${line.label}: ` : ""}
                  {formatBrl(line.charge.amount_cents)}
                  <StatusBadge tone={examFeeTones[line.charge.status]}>{examFeeLabels[line.charge.status]}</StatusBadge>
                  {line.charge.status === "pending" || line.charge.status === "overdue" ? (
                    <Link href={props.billingHref} className="font-medium text-primary underline-offset-4 hover:underline">
                      Pagar
                    </Link>
                  ) : null}
                </p>
              ) : null
            )
          : null}
      </div>
      <div className="flex flex-wrap items-center gap-2 empty:hidden md:col-start-2 md:row-start-1 md:justify-end">
        {EVENT_ALBUM_REGISTRATION_STATUSES.some((status) => status === registration.status) ? (
          <Button asChild variant="outline" size="sm" className="min-h-11"><Link href={eventAlbumPath(event.$id)}>Álbum</Link></Button>
        ) : null}
        {confirmInterest ? (
          <form action={confirmInterestAction}>
            <input type="hidden" name="registration_id" value={registration.$id} />
            <input type="hidden" name="return_to" value={props.returnTo} />
            <FormSubmitButton size="sm" className="min-h-9" pendingLabel="Confirmando…">
              Confirmar vaga
            </FormSubmitButton>
          </form>
        ) : null}
        {cancellable ? <CancelRegistrationDialog registrationId={registration.$id} returnTo={props.returnTo} personName={event.title} hasPaidCharge={false} /> : null}
      </div>
    </div>
    {paid && canCancel && ["confirmed", "pending_approval"].includes(registration.status) ? <p className="text-sm text-muted-foreground">Para cancelar uma inscrição paga, fale com o professor.</p> : null}
    {championship ? <ChampionshipEntryDetails entry={entry} viewer={props.viewer} returnTo={props.returnTo} /> : null}
    </li>
  );
}

export function StudentEventsView(props: StudentEventsViewProps) {
  if (!props.hasStudent) {
    return <EmptyState illustration="empty-journey" title="Cadastro de aluno não encontrado" description="Conclua a matrícula para ver e se inscrever nos eventos da academia." />;
  }
  return (
    <div className="space-y-8">
      <section className="space-y-3" aria-labelledby="eventos-abertos">
        <h2 id="eventos-abertos" className="text-base font-semibold">
          Próximos eventos
        </h2>
        {props.open.length === 0 ? (
          <EmptyState illustration="empty-agenda" title="Nenhum evento no momento" description="Campeonatos, aulões, seminários e confraternizações aparecem aqui assim que o professor publicar." />
        ) : (
          <ul className="grid items-stretch gap-4 lg:grid-cols-2">
            {props.open.map((item) => <OpenEventCard key={item.event.$id} item={item} props={props} />)}
          </ul>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="minhas-inscricoes">
        <h2 id="minhas-inscricoes" className="text-base font-semibold">
          Minhas inscrições
        </h2>
        {props.upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma inscrição ativa.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl bg-card">
            {props.upcoming.map((entry) => (
              <RegistrationRow key={entry.registration.$id} entry={entry} props={props} canCancel />
            ))}
          </ul>
        )}
      </section>

      {props.past.length ? (
        <section className="space-y-3" aria-labelledby="historico-eventos">
          <h2 id="historico-eventos" className="text-base font-semibold">
            Histórico
          </h2>
          <ul className="divide-y divide-border rounded-xl bg-card">
            {props.past.map((entry) => (
              <RegistrationRow key={entry.registration.$id} entry={entry} props={props} canCancel={false} />
            ))}
          </ul>
        </section>
      ) : null}
      <p className="text-sm text-muted-foreground">
        Exames de faixa ficam em{" "}
        <Link href={props.examsHref} className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">
          Graduação › Exames
        </Link>
        .
      </p>
    </div>
  );
}
