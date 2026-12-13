"use client";

import { useState, useSyncExternalStore } from "react";
import { Timer, TimerArea, TimerItem, remainingMsUntilDate } from "@/components/ui/timer";
import { cn } from "@/lib/utils";
import { eventDayKey, saoPauloInstant } from "@/features/events/dates";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

type Props = {
  startsAt: string;
  status: string;
  eventType?: string;
  className?: string;
};

/** Countdown date pattern from shadcn.io, using the same Ark UI timer primitive. */
export function EventCountdown({ startsAt, status, eventType = "belt_exam", className }: Props) {
  const mounted = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  if (!["belt_exam", "championship"].includes(eventType) || ["draft", "cancelled", "completed"].includes(status) || !Number.isFinite(Date.parse(startsAt))) return null;
  if (status === "in_progress") return <p className={cn("text-sm font-medium text-foreground", className)}>Em andamento</p>;
  return (
    <div className={cn("text-sm", className)}>
      {mounted ? <CountdownClock key={startsAt + eventType} startsAt={startsAt} dayOnly={eventType === "belt_exam"} /> : <span className="block h-12" aria-hidden="true" />}
    </div>
  );
}

function CountdownClock({ startsAt, dayOnly }: { startsAt: string; dayOnly: boolean }) {
  // O cadastro de exames informa apenas a data. Não atribui horário à banca.
  const [remaining] = useState(() => remainingMsUntilDate(dayOnly ? new Date(Date.parse(saoPauloInstant(eventDayKey(startsAt))) + 86400000 - 1) : startsAt));
  const [complete, setComplete] = useState(remaining === 0);
  const [today, setToday] = useState(dayOnly && remaining < 86400000);
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{complete ? (dayOnly ? "Data do exame já passou" : "Horário de início alcançado") : today ? "É hoje" : "Começa em"}</p>
      {!complete ? (
        <Timer countdown autoStart startMs={remaining} onComplete={() => setComplete(true)}
          onTick={({ time }) => { if (dayOnly) setToday(time.days === 0); }}
          translations={{ areaLabel: (time) => dayOnly ? `Faltam ${time.days} dias` : `Faltam ${time.days} dias, ${time.hours} horas, ${time.minutes} minutos e ${time.seconds} segundos` }}>
          <TimerArea aria-live="off" className={cn("flex-wrap gap-2", today && "hidden")}>
            {(dayOnly ? (["days"] as const) : (["days", "hours", "minutes", "seconds"] as const)).map((unit, index) => (
              <span key={unit} className="inline-flex items-baseline gap-1">
                <TimerItem type={unit} />
                <span aria-hidden="true" className="text-xs text-muted-foreground">{["dias", "h", "min", "s"][index]}</span>
              </span>
            ))}
          </TimerArea>
        </Timer>
      ) : <p className="text-sm text-foreground">Confira as orientações da equipe.</p>}
    </div>
  );
}
