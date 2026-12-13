import { EventCountdown } from "@/features/events/components/event-countdown";
import Link from "next/link";
import { cache, Suspense } from "react";
import { ExamBundleSections } from "./exam-board";
import { Button } from "@/components/ui/button";
import { CopySharedLink } from "@/components/shared/copy-shared-link";
import { sharedPath } from "@/lib/navigation/shared-links";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { OperationToast } from "@/components/shared/operation-toast";
import { StatusBadge } from "@/components/shared/status-badge";
import { InlineRowsSkeleton, InlineValueSkeleton } from "@/components/skeletons";
import { examEventLabels, examEventTones, formatExamDate } from "@/features/exams/labels";
import { getExamEvent } from "@/features/exams/service";
import { requireProfile } from "@/lib/auth/session";
import { eventAlbumPath, ROUTES } from "@/lib/navigation/routes";

const loadExamEvent = cache((eventId: string) => getExamEvent(eventId));

async function ExamTitle({ eventId }: { eventId: string }) {
  const event = await loadExamEvent(eventId);
  return <>{event.name}</>;
}

async function ExamSubtitle({ eventId }: { eventId: string }) {
  const event = await loadExamEvent(eventId);
  return (
    <>
      {formatExamDate(event.event_date, { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
      {" · "}
      {event.location || "Local não informado"}
    </>
  );
}

async function ExamCountdown({ eventId }: { eventId: string }) {
  const event = await loadExamEvent(eventId);
  return <EventCountdown startsAt={event.event_date} status={event.status} />;
}

async function ExamStatusHeaderAction({ eventId }: { eventId: string }) {
  const event = await loadExamEvent(eventId);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="break-words text-lg font-semibold">{event.name}</span>
      <span className="text-sm text-muted-foreground">{formatExamDate(event.event_date, { day: "2-digit", month: "short", year: "numeric" })}</span>
      <StatusBadge tone={examEventTones[event.status]}>{examEventLabels[event.status]}</StatusBadge>
    </div>
  );
}

export default async function ExamDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ added?: string; graded?: string; cancelled?: string; error?: string; study?: string }>;
}) {
  const [admin, { eventId }, query] = await Promise.all([
    requireProfile("admin"),
    params,
    searchParams,
  ]);

  const notice = query.added
    ? "Convite enviado. A cobrança será gerada após o aceite."
    : query.graded
      ? "Resultado registrado e graduação atualizada."
      : query.cancelled
        ? "Inscrição cancelada com sucesso."
        : undefined;

  return (
    <PortalShell
      profile={admin}
      back={{ label: "Exames de faixa", href: ROUTES.adminExams }}
      title={
        <Suspense fallback={<InlineValueSkeleton className="h-7 w-52" />}>
          <ExamTitle eventId={eventId} />
        </Suspense>
      }
      subtitle={
        <Suspense fallback={<InlineValueSkeleton className="h-4 w-64" />}>
          <ExamSubtitle eventId={eventId} />
        </Suspense>
      }
      headerActions={
        <Suspense fallback={<InlineValueSkeleton className="h-6 w-20 rounded-full" />}>
          <ExamStatusHeaderAction eventId={eventId} />
        </Suspense>
      }
    >
      <div className="w-full min-w-0 space-y-6">
        <Suspense fallback={null}><ExamCountdown eventId={eventId} /></Suspense>
        <div className="flex flex-wrap gap-2">
          <CopySharedLink path={sharedPath("exame", eventId)} label="Copiar link do exame" />
          <CopySharedLink path={sharedPath("pagamento", eventId)} label="Copiar link de pagamento" />
          <Button asChild variant="outline"><Link href={eventAlbumPath(eventId)}>Álbum</Link></Button>
          <Button asChild variant="outline"><Link href={"/admin/eventos/exames/certificados?event=" + encodeURIComponent(eventId)}>Certificados desta banca</Link></Button>
        </div>
        {query.study === "saved" ? <OperationToast tone="success" title="Orientações publicadas" clearParams={["study"]} /> : null}
        {query.study === "error" ? <OperationToast tone="error" title="Não foi possível publicar as orientações" description="Confira o conteúdo e a revisão atual da banca antes de tentar novamente." clearParams={["study"]} /> : null}
        {notice ? (
          <OperationToast
            tone="success"
            title={notice}
            clearParams={["added", "graded", "cancelled"]}
          />
        ) : null}
        {query.error ? (
          <OperationToast
            tone="error"
            title="Não foi possível concluir a operação"
            description={
              query.error === "cancel"
                ? "Cobranças já quitadas exigem optar entre conceder crédito futuro ou manter o valor arrecadado."
                : query.error === "participant"
                  ? "Verifique se o aluno possui matrícula ativa e a graduação pretendida é superior à atual."
                  : query.error === "event-cancel"
                    ? "Trate ou cancele todas as inscrições em aberto antes de cancelar o exame."
                    : "Confira os dados enviados e tente novamente."
            }
            clearParams={["error"]}
          />
        ) : null}

        <Suspense fallback={<InlineRowsSkeleton rows={5} label="Carregando banca de exame…" />}>
          <ExamBundleSections eventId={eventId} />
        </Suspense>
      </div>
    </PortalShell>
  );
}
