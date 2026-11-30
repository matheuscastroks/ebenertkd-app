import { getCurrentProfile } from "@/lib/auth/session";
import { MAX_EVENT_MEDIA_BYTES } from "@/features/events/event-media-rules";
import { publishEventMedia } from "@/features/events/event-media-service";

export async function POST(request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const actor = await getCurrentProfile();
  if (!actor || actor.role !== "admin") return Response.json({ error: "admin_required" }, { status: 403 });
  const origin = request.headers.get("origin");
  const requestHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host") || new URL(request.url).host;
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== requestHost)) {
    return Response.json({ error: "admin_required" }, { status: 403 });
  }

  const maximumBodySize = MAX_EVENT_MEDIA_BYTES + 8192;
  if (Number(request.headers.get("content-length")) > maximumBodySize) {
    return Response.json({ error: "album_file_size" }, { status: 413 });
  }

  const payload = await request.formData().catch(() => null);
  const file = payload?.get("media");
  const caption = payload?.get("caption");
  if (!(file instanceof File) || (caption != null && typeof caption !== "string")) {
    return Response.json({ error: "album_file_required" }, { status: 400 });
  }

  const { eventId } = await params;
  try {
    const { duplicate } = await publishEventMedia(actor, eventId, file, caption?.trim() ?? "");
    return Response.json({ duplicate }, { status: duplicate ? 200 : 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const statusByCode: Record<string, number> = {
      album_file_size: 413,
      album_file_type: 415,
      album_caption_too_long: 400,
      album_upload_conflict: 409,
      event_not_found: 404
    };
    if (Object.hasOwn(statusByCode, code)) return Response.json({ error: code }, { status: statusByCode[code] });
    return Response.json({ error: "album_upload_failed" }, { status: 500 });
  }
}
