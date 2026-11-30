import "server-only";

import { createHash } from "node:crypto";
import { AppwriteException, Query, type Models } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import type { Profile } from "@/features/auth/types";
import { listGuardianMinors } from "@/features/families/service";
import type { Student } from "@/features/students/types";
import { listAllRows } from "@/lib/appwrite/all-rows";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";
import {
  canAccessEventMedia, EVENT_ALBUM_REGISTRATION_STATUSES, EVENT_MEDIA_FILE_EXTENSIONS,
  EXAM_ALBUM_PARTICIPANT_STATUSES, isEventMediaMimeType, MAX_EVENT_MEDIA_BYTES,
  validateEventMediaBytes, type EventMediaMimeType
} from "./event-media-rules";
import type { Event } from "./types";

type EventMedia = Models.Row & {
  event_id: string;
  file_id: string;
  mime_type: EventMediaMimeType;
  original_name: string;
  size_bytes: number;
  content_hash: string;
  caption?: string | null;
  created_at: string;
  created_by_account_id: string;
};

async function accessibleAlbumEvent(actor: Profile, eventId: string) {
  const { tables, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const event = await tables.getRow<Event>({ databaseId, tableId: APPWRITE_IDS.tables.events, rowId: eventId })
    .catch((error) => { if (error instanceof AppwriteException && error.code === 404) return null; throw error; });
  if (!event || actor.status !== "active") return null;
  if (actor.role === "admin") return event;
  if (event.status === "draft") return null;

  const profileIds = actor.capabilities.includes("student") ? [actor.$id] : [];
  if (actor.role !== "minor_student" && actor.capabilities.includes("guardian")) {
    const linked = await listGuardianMinors(actor);
    profileIds.push(...linked.filter((profile) => profile.status === "active").map((profile) => profile.$id));
  }
  if (!profileIds.length) return null;
  const studentIds = (await tables.listRows<Student>({
    databaseId,
    tableId: APPWRITE_IDS.tables.students,
    queries: [Query.equal("profile_id", [...new Set(profileIds)]), Query.limit(profileIds.length)]
  })).rows.map((student) => student.$id);
  if (!studentIds.length) return null;

  const exam = event.event_type === "belt_exam";
  const tableId = exam ? APPWRITE_IDS.tables.examParticipants : APPWRITE_IDS.tables.eventRegistrations;
  const allowedStatuses = exam ? EXAM_ALBUM_PARTICIPANT_STATUSES : EVENT_ALBUM_REGISTRATION_STATUSES;
  const matches = await tables.listRows({
    databaseId, tableId,
    queries: [Query.equal("event_id", [eventId]), Query.equal("student_id", studentIds), Query.equal("status", [...allowedStatuses]), Query.limit(1)]
  });
  return canAccessEventMedia(actor.role, event.status, matches.rows.length > 0) ? event : null;
}

export async function getEventAlbum(actor: Profile, eventId: string) {
  const event = await accessibleAlbumEvent(actor, eventId);
  if (!event) return null;
  const media = await listAllRows<EventMedia>(APPWRITE_IDS.tables.eventMedia, [
    Query.equal("event_id", [eventId]),
    Query.orderDesc("created_at")
  ]);
  return { event, media };
}

export async function getEventMedia(actor: Profile, eventId: string, mediaId: string) {
  const event = await accessibleAlbumEvent(actor, eventId);
  if (!event) return null;
  const { tables, config } = createAppwriteAdminClient();
  const media = await tables.getRow<EventMedia>({ databaseId: config.databaseId, tableId: APPWRITE_IDS.tables.eventMedia, rowId: mediaId })
    .catch((error) => { if (error instanceof AppwriteException && error.code === 404) return null; throw error; });
  if (!media || media.event_id !== eventId || !isEventMediaMimeType(media.mime_type)) return null;
  return media;
}

export async function publishEventMedia(actor: Profile, eventId: string, file: File, caption: string) {
  if (actor.role !== "admin" || actor.status !== "active") throw new Error("admin_required");
  if (!await accessibleAlbumEvent(actor, eventId)) throw new Error("event_not_found");
  if (file.size < 1 || file.size > MAX_EVENT_MEDIA_BYTES) throw new Error("album_file_size");
  if (caption.length > 300) throw new Error("album_caption_too_long");
  const mimeType = file.type;
  if (!isEventMediaMimeType(mimeType) || !validateEventMediaBytes(mimeType, new Uint8Array(await file.slice(0, 4096).arrayBuffer()))) {
    throw new Error("album_file_type");
  }

  const { tables, storage, config } = createAppwriteAdminClient();
  const databaseId = config.databaseId;
  const tableId = APPWRITE_IDS.tables.eventMedia;
  const bucketId = APPWRITE_IDS.eventMediaBucket;
  const originalName = file.name.split(/[\\/]/).at(-1)?.trim().slice(0, 200) || "Arquivo";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentHash = createHash("sha256").update(bytes).digest("hex");
  const fileId = createHash("sha256").update(eventId + ":" + contentHash).digest("hex").slice(0, 36);
  const existing = await tables.getRow<EventMedia>({ databaseId, tableId, rowId: fileId })
    .catch((error) => { if (error instanceof AppwriteException && error.code === 404) return null; throw error; });
  if (existing) return { duplicate: true };

  try {
    await storage.createFile({
      bucketId, fileId, file: InputFile.fromBuffer(bytes, fileId + "." + EVENT_MEDIA_FILE_EXTENSIONS[mimeType]), permissions: []
    });
  } catch (error) {
    if (!(error instanceof AppwriteException) || error.code !== 409) throw error;
    const uploaded = await storage.getFile({ bucketId, fileId });
    if (uploaded.sizeOriginal !== file.size || uploaded.chunksUploaded !== uploaded.chunksTotal) {
      throw new Error("album_upload_conflict");
    }
    // Um upload completo ainda sem registro é seguro para reaproveitar: o ID inclui o hash do conteúdo.
  }

  try {
    await tables.createRow<EventMedia>({ databaseId, tableId, rowId: fileId, permissions: [], data: {
      event_id: eventId,
      file_id: fileId,
      mime_type: mimeType,
      original_name: originalName,
      size_bytes: file.size,
      content_hash: contentHash,
      caption: caption || null,
      created_at: new Date().toISOString(),
      created_by_account_id: actor.account_id
    } });
  } catch (error) {
    // A tentativa de gravação pode ter terminado no servidor mesmo se a resposta se perdeu.
    const saved = await tables.getRow<EventMedia>({ databaseId, tableId, rowId: fileId }).catch(() => null);
    if (saved?.event_id === eventId && saved.content_hash === contentHash) return { duplicate: true };
    // O arquivo continua privado e pode ser associado ao álbum ao repetir o envio.
    throw error;
  }
  return { duplicate: false };
}
