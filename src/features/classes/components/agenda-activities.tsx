"use client";

import Link from "next/link";
import { Clock, MapPin, ArrowRight } from "lucide-react";
import { ReadableDate } from "@/components/shared/readable-date";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatEventTime } from "@/features/events/dates";
import { EVENT_TYPE_LABEL } from "@/features/events/labels";
import type { AgendaEvent, AgendaTraining } from "../monthly-agenda-rules";
import type { AttendanceCalendarStatus } from "../attendance-calendar-rules";
import { AddToCalendarButton } from "./add-to-calendar-button";
import { ROUTES } from "@/lib/navigation/routes";

const statuses: Record<AttendanceCalendarStatus, { label: string; tone: StatusTone }> = {
  present: { label: "Presente", tone: "success" },
  absent: { label: "Falta", tone: "danger" },
  excused: { label: "Falta justificada", tone: "warning" },
  scheduled: { label: "Previsto", tone: "neutral" },
  not_recorded: { label: "Sem chamada registrada", tone: "neutral" },
  cancelled: { label: "Cancelado", tone: "neutral" }
};

function TimeAndPlace({ time, location }: { time: string; location: string | null }) {
  return <div className="space-y-1 text-sm">
    <p className="flex items-center gap-2 font-medium tabular-nums"><Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />{time}</p>
    {location ? <p className="flex items-start gap-2 text-muted-foreground"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>{location}</span></p> : null}
  </div>;
}

export function AgendaTrainingDetail({ item }: { item: AgendaTraining }) {
  const status = statuses[item.status];
  return <article className="space-y-2 py-4 first:pt-0 last:pb-0" aria-label={item.className}>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <h3 className="text-base font-semibold">{item.className}</h3>
      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
    </div>
    {item.kind === "makeup" ? <p className="text-sm text-info-foreground">Treino de reposição</p> : null}
    <TimeAndPlace time={`${item.startTime} às ${item.endTime}`} location={item.location} />
    {item.status === "scheduled" ? <AddToCalendarButton uid={item.id} title={`Taekwondo · ${item.className}`} date={item.date} startTime={item.startTime} endTime={item.endTime} location={item.location} fileName={`treino-${item.date}`} label="Salvar treino" variant="ghost" align="start" /> : null}
  </article>;
}

export function AgendaEventDetail({ event }: { event: AgendaEvent }) {
  return <article className="space-y-2 py-4 first:pt-0 last:pb-0" aria-label={event.name}>
    <p className="text-xs text-muted-foreground">{EVENT_TYPE_LABEL[event.type]}</p>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <h3 className="text-base font-semibold">{event.name}</h3>
      {event.status === "cancelled" ? <StatusBadge>Cancelado</StatusBadge> : event.status === "completed" ? <StatusBadge>Concluído</StatusBadge> : null}
    </div>
    <TimeAndPlace time={formatEventTime(event.startsAt)} location={event.location} />
    {event.description ? <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{event.description}</p> : null}
    <Button asChild variant="outline" size="sm" className="min-h-11">
      <Link href={event.type === "belt_exam" ? ROUTES.studentExams : ROUTES.studentEvents}>
        {event.type === "belt_exam" ? "Ver exames de faixa" : "Ver evento e inscrições"}<ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </Button>
  </article>;
}

export function AgendaMonthOverview({ events, nextTraining, now, onSelect }: { events: AgendaEvent[]; nextTraining?: AgendaTraining; now: string; onSelect: (day: string) => void }) {
  const ongoing = nextTraining && Date.parse(`${nextTraining.date}T${nextTraining.startTime}:00-03:00`) <= Date.parse(now);
  return <div className="space-y-4">
    <section aria-labelledby="next-agenda-training" className="space-y-2">
      <h2 id="next-agenda-training" className="text-sm font-semibold">{ongoing ? "Treino em andamento" : "Próximo treino no mês"}</h2>
      {nextTraining ? <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="min-w-0 space-y-1">
          <p className="text-lg font-semibold leading-snug"><ReadableDate value={nextTraining.date} weekday /></p>
          <p className="text-sm font-semibold tabular-nums">{nextTraining.startTime} às {nextTraining.endTime}</p>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <p>{nextTraining.className}</p>
            {nextTraining.location ? <p className="flex max-w-full items-start gap-1.5"><MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /><span>{nextTraining.location}</span></p> : null}
          </div>
        </div>
        <Button variant="ghost" size="sm" className="min-h-11" onClick={() => onSelect(nextTraining.date)}>Ver dia<ArrowRight className="size-4" aria-hidden="true" /></Button>
      </div> : <p className="text-sm leading-relaxed text-muted-foreground">Nenhum outro treino previsto neste mês.</p>}
    </section>
    <section aria-labelledby="month-events" className="space-y-2 border-t border-border pt-4">
      <h2 id="month-events" className="text-sm font-semibold">Eventos do mês</h2>
      {events.length ? <ul className="divide-y divide-border" aria-label="Eventos do mês">
        {events.map((event) => <li key={event.id}>
          <button
            type="button"
            className="flex min-h-12 w-full items-center gap-3 rounded-md px-1.5 py-2 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
            onClick={() => onSelect(event.date)}
            aria-label={`${event.name}, dia ${Number(event.date.slice(8))}`}
          >
            <span className="min-w-7 text-center text-base font-semibold tabular-nums" aria-hidden="true">{Number(event.date.slice(8))}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium leading-snug">{event.name}</span>
              <span className="block text-xs leading-relaxed text-muted-foreground">{event.status === "cancelled" ? "Cancelado" : formatEventTime(event.startsAt)} · {EVENT_TYPE_LABEL[event.type]}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>
        </li>)}
      </ul> : <p className="text-sm leading-relaxed text-muted-foreground">Nenhum evento neste mês.</p>}
    </section>
  </div>;
}
