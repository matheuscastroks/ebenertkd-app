import { getEventMedia } from "@/features/events/event-media-service";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { readServerAppwriteConfig } from "@/lib/appwrite/config";
import { getCurrentProfile } from "@/lib/auth/session";

export async function GET(request: Request, { params }: { params: Promise<{ eventId: string; mediaId: string }> }) {
  const actor = await getCurrentProfile();
  if (!actor) return new Response(null, { status: 404 });
  const { eventId, mediaId } = await params;
  const media = await getEventMedia(actor, eventId, mediaId);
  if (!media) return new Response(null, { status: 404 });

  const range = request.headers.get("range");
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "Content-Type": media.mime_type,
    "Content-Disposition": "inline",
    "X-Content-Type-Options": "nosniff"
  });
  if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) {
    headers.set("Content-Range", "bytes */" + media.size_bytes);
    return new Response(null, { status: 416, headers });
  }

  const config = readServerAppwriteConfig();
  const url = config.endpoint.replace(/\/$/, "") + "/storage/buckets/" + APPWRITE_IDS.eventMediaBucket
    + "/files/" + encodeURIComponent(media.file_id) + "/view";
  const appwriteHeaders = new Headers({ "X-Appwrite-Project": config.projectId, "X-Appwrite-Key": config.apiKey });
  if (range) appwriteHeaders.set("Range", range);
  const upstream = await fetch(url, { headers: appwriteHeaders, redirect: "error", cache: "no-store", signal: request.signal })
    .catch(() => null);
  if (!upstream) return new Response(null, { status: 503, headers });
  if (![200, 206, 416].includes(upstream.status)) {
    await upstream.body?.cancel();
    return new Response(null, { status: upstream.status === 404 ? 404 : 503, headers });
  }

  for (const name of ["Accept-Ranges", "Content-Range", "Content-Length"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (upstream.status === 416) {
    await upstream.body?.cancel();
    headers.delete("Content-Length");
    return new Response(null, { status: 416, headers });
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
