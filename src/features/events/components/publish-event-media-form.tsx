"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { ImageUploadInput } from "@/components/shared/image-upload-input";
import { Input } from "@/components/ui/input";
import { EVENT_MEDIA_FILE_EXTENSIONS, MAX_EVENT_MEDIA_BYTES } from "@/features/events/event-media-rules";

const errors: Record<string, string> = {
  album_file_required: "Escolha uma foto ou um vídeo.",
  album_file_size: "O arquivo deve ter até 50 MB.",
  album_file_type: "Use uma foto JPG, PNG ou WebP, ou um vídeo MP4 ou WebM.",
  album_caption_too_long: "A legenda deve ter até 300 caracteres.",
  album_upload_conflict: "Já existe um envio deste arquivo em andamento. Aguarde e tente novamente.",
  admin_required: "Entre com a conta do professor para publicar."
};

export function PublishEventMediaForm({ eventId }: { eventId: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const payload = new FormData(form);
    const media = payload.get("media");
    if (!(media instanceof File) || media.size < 1 || media.size > MAX_EVENT_MEDIA_BYTES) {
      setError(media instanceof File && media.size > MAX_EVENT_MEDIA_BYTES ? errors.album_file_size : errors.album_file_required);
      return;
    }

    setPending(true);
    setError("");
    try {
      const result = await fetch("/api/events/" + encodeURIComponent(eventId) + "/media", {
        method: "POST",
        body: payload
      });
      const data = await result.json().catch(() => null);
      if (!result.ok) {
        setError(errors[data?.error] ?? "Não foi possível publicar o arquivo. Tente novamente.");
        return;
      }
      if (data?.duplicate) toast.info("Este arquivo já está no álbum");
      else toast.success("Arquivo publicado");
      form.reset();
      router.refresh();
    } catch {
      setError("A conexão foi interrompida. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={publish} aria-busy={pending} aria-labelledby="publish-album-title" className="space-y-4 rounded-xl bg-card p-4 shadow-xs sm:p-5">
      <h2 id="publish-album-title" className="font-semibold">Publicar foto ou vídeo</h2>
      <Field>
        <FieldLabel htmlFor="event-media-file">Arquivo</FieldLabel>
        <ImageUploadInput maxBytes={MAX_EVENT_MEDIA_BYTES} id="event-media-file" name="media" accept={Object.keys(EVENT_MEDIA_FILE_EXTENSIONS).join(",")} required disabled={pending} />
        <FieldDescription>Até 50 MB. Participantes e responsáveis vinculados poderão ver o arquivo.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="event-media-caption">Legenda</FieldLabel>
        <Input id="event-media-caption" name="caption" maxLength={300} disabled={pending} />
      </Field>
      {error ? <p role="alert" className="text-sm text-danger-text">{error}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? "Publicando…" : "Publicar"}</Button>
    </form>
  );
}
