import type { AppRole } from "@/lib/auth/auth-utils";
import { detectFileKind } from "@/features/students/rules";
import type { EventStatus } from "./types";

export const MAX_EVENT_MEDIA_BYTES = 50 * 1024 * 1024;
export const EVENT_MEDIA_FILE_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm"
} as const;
export type EventMediaMimeType = keyof typeof EVENT_MEDIA_FILE_EXTENSIONS;
export const EVENT_ALBUM_REGISTRATION_STATUSES = ["confirmed", "checked_in", "completed"] as const;
export const EXAM_ALBUM_PARTICIPANT_STATUSES = ["registered", "approved", "failed", "absent"] as const;

export function canAccessEventMedia(role: AppRole, status: EventStatus, hasParticipation: boolean) {
  return role === "admin" || (status !== "draft" && hasParticipation);
}

export function isEventMediaMimeType(type: string): type is EventMediaMimeType {
  return Object.hasOwn(EVENT_MEDIA_FILE_EXTENSIONS, type);
}

const MP4_BRANDS = new Set(["isom", "iso2", "iso3", "iso4", "iso5", "iso6", "mp41", "mp42", "avc1", "M4V ", "dash", "MSNV"]);

export function validateEventMediaBytes(type: string, bytes: Uint8Array) {
  if (!isEventMediaMimeType(type)) return false;
  if (type.startsWith("image/")) return detectFileKind(bytes) === type;
  if (type === "video/mp4") {
    const box = new TextDecoder().decode(bytes.subarray(4, 8));
    const brand = new TextDecoder().decode(bytes.subarray(8, 12));
    const boxSize = bytes.length >= 4 ? new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0) : 0;
    return bytes.length >= 16 && boxSize >= 16 && box === "ftyp" && MP4_BRANDS.has(brand);
  }
  const ebml = bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  return ebml && new TextDecoder().decode(bytes.subarray(4, 4096)).includes("webm");
}
