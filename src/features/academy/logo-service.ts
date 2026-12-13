import "server-only";
import { createHash } from "node:crypto";
import { AppwriteException } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import sharp from "sharp";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";

export class InvalidLogo extends Error {}

export async function normalizeLogo(file: File) {
  if (file.size > 5 * 1024 * 1024) throw new InvalidLogo();
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16_000_000 });
    const { format, pages } = await image.metadata();
    if (!["png", "jpeg", "webp"].includes(format) || (pages ?? 1) > 1) throw new InvalidLogo();
    return await image.rotate().resize(512, 512, { fit: "inside", withoutEnlargement: true }).webp({ quality: 94 }).toBuffer();
  } catch {
    throw new InvalidLogo();
  }
}

export async function storeLogo(file: File) {
  const bytes = await normalizeLogo(file);
  const fileId = "logo-" + createHash("sha256").update(bytes).digest("hex").slice(0, 30);
  const { storage } = createAppwriteAdminClient();
  try {
    await storage.createFile({
      bucketId: APPWRITE_IDS.bucket, fileId,
      file: InputFile.fromBuffer(bytes, "logo.webp"), permissions: []
    });
  } catch (error) {
    if (!(error instanceof AppwriteException && error.code === 409)) throw error;
  }
  return fileId;
}
