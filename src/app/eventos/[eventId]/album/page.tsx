import Image from "next/image";
import { notFound } from "next/navigation";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { PublishEventMediaForm } from "@/features/events/components/publish-event-media-form";
import { getEventAlbum } from "@/features/events/event-media-service";
import { requireProfile } from "@/lib/auth/session";
import { adminEventPath, adminExamPath } from "@/lib/navigation/routes";
import { sharedPath } from "@/lib/navigation/shared-links";

export default async function EventAlbumPage({ params }: { params: Promise<{ eventId: string }> }) {
  const [actor, { eventId }] = await Promise.all([requireProfile(), params]);
  const data = await getEventAlbum(actor, eventId);
  if (!data) notFound();

  const { event, media } = data;
  const exam = event.event_type === "belt_exam";
  const admin = actor.role === "admin";
  const back = admin
    ? (exam ? adminExamPath(eventId) : adminEventPath(eventId))
    : sharedPath(exam ? "exame" : "evento", eventId);

  return (
    <PortalShell profile={actor} title="Álbum" subtitle={event.title} back={{ href: back, label: exam ? "Exame de faixa" : "Evento" }}>
      <div className="space-y-4">
        {admin ? <PublishEventMediaForm eventId={eventId} /> : null}
        {media.length ? (
          <ul className="grid gap-x-4 gap-y-8 sm:grid-cols-2 xl:grid-cols-3" aria-label="Fotos e vídeos do evento">
            {media.map((item) => {
              const url = "/api/events/" + encodeURIComponent(eventId) + "/media/" + encodeURIComponent(item.$id);
              const label = item.caption || item.original_name;
              return (
                <li key={item.$id} className="min-w-0 rounded-xl border border-border bg-card p-2 [--album-card-inset:--spacing(2)]">
                  <figure>
                    <div className="relative aspect-video overflow-hidden rounded-[max(8px,calc(var(--radius-xl)-var(--album-card-inset)))] border border-border bg-muted">
                      {item.mime_type.startsWith("video/") ? (
                        <video className="size-full object-contain" aria-label={label} controls playsInline preload="metadata">
                          <source src={url} type={item.mime_type} />
                        </video>
                      ) : <Image src={url} alt={label} className="object-cover" sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw" fill unoptimized />}
                    </div>
                    <figcaption className="flex flex-wrap items-center justify-between gap-2 p-3">
                      <span className="min-w-0 text-sm [overflow-wrap:anywhere]">{label}</span>
                      <Button asChild variant="ghost" size="sm">
                        <a href={url} download={item.original_name} aria-label={"Baixar " + label}>Baixar</a>
                      </Button>
                    </figcaption>
                  </figure>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState illustration="empty-agenda" title="O álbum ainda está vazio" description="As fotos e os vídeos publicados aparecem aqui." />
        )}
      </div>
    </PortalShell>
  );
}
