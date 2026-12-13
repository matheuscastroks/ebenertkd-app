import sharp from "sharp";
import { appIconSizes } from "@/features/academy/app-icon";
import { getAcademyIdentity } from "@/features/academy/config-service";
import { DEFAULT_ACADEMY_IDENTITY } from "@/features/academy/defaults";
import { contrastRatio, isHexColor } from "@/features/academy/validators";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";

function dobok(size: number, color: string, badge: boolean) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    ${badge ? "" : `<path fill="${color}" d="M0 0H100V100H0Z"/>`}
    <g transform="translate(50 50) scale(${badge ? 1 : 0.78}) translate(-50 -50)">
      <path fill="#fff" stroke="${badge ? "none" : "#141923"}" stroke-width="3" d="M29 13H71L84 23 98 50 81 59 74 45V87H26V45L19 59 2 50 16 23Z"/>
      <path fill="${badge ? "none" : "#c7d1dc"}" d="M27 46 36 63 27 84ZM73 46 64 63 73 84ZM33 15H67L50 33Z"/>
      <path fill="${badge ? color : "#141923"}" d="M21 19 30 12 50 34 70 12 79 19 50 51ZM24 59H76V70H24ZM49 64 58 70 44 92 34 87Z"/>
    </g>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function brandedIcon(fileId: string, size: number, color: string, maskable: boolean) {
  const { storage } = createAppwriteAdminClient();
  const bytes = await storage.getFileDownload({ bucketId: APPWRITE_IDS.bucket, fileId });
  const logo = sharp(Buffer.from(bytes), { limitInputPixels: 512 * 512 });
  if ((await logo.metadata()).format !== "webp") throw new Error("Invalid academy logo");
  // Keep the corners of the logo inside the circular safe zone on Android.
  const side = Math.round(size * (maskable ? 0.56 : 0.78));
  const { data: input, info } = await logo.resize(side, side, { fit: "inside" }).ensureAlpha().png().toBuffer({ resolveWithObject: true });
  const image = sharp({ create: { width: size, height: size, channels: 3, background: color } });
  // Contrast only along the silhouette, so transparent areas retain the academy background.
  const border = contrastRatio(color, "#ffffff") > contrastRatio(color, "#141923") ? "#ffffff" : "#141923";
  const width = Math.max(1, Math.round(size * 0.012));
  const alpha = await sharp(input).extractChannel("alpha").toBuffer();
  const outline = await sharp({
    create: { width: info.width, height: info.height, channels: 3, background: border }
  }).joinChannel(alpha).png().toBuffer();
  const left = Math.floor((size - info.width) / 2);
  const top = Math.floor((size - info.height) / 2);
  return image.composite([
    ...[[0, -width], [width, 0], [0, width], [-width, 0]].map(([x, y]) => ({
      input: outline, left: left + x, top: top + y
    })),
    { input, left, top },
  ]).png().toBuffer();
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const size = appIconSizes.find((size) => String(size) === params.get("size"));
  if (!size) return new Response(null, { status: 400 });
  const maskable = params.get("maskable") === "1";
  const badge = params.get("badge") === "1";
  const { theme_color, logo_file_id } = await getAcademyIdentity();
  const color = isHexColor(theme_color) ? theme_color : DEFAULT_ACADEMY_IDENTITY.theme_color;
  const fileId = params.get("dobok") !== "1" && logo_file_id && /^logo-[a-f0-9]{30}$/.test(logo_file_id) ? logo_file_id : null;
  const headers = {
    "Content-Type": "image/png",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=0, must-revalidate",
    ETag: `"dobok-2-${color.slice(1)}-${fileId ?? "none"}-${size}-${maskable}-${badge}"`
  };
  if (request.headers.get("if-none-match") === headers.ETag) return new Response(null, { status: 304, headers });
  if (fileId && !badge) {
    try {
      const png = await brandedIcon(fileId, size, color, maskable);
      return new Response(new Uint8Array(png), { headers });
    } catch {
      // Retry storage on the next request instead of caching a temporary fallback.
      return new Response(new Uint8Array(await dobok(size, color, false)), {
        headers: { "Content-Type": "image/png", "Cache-Control": "no-store" }
      });
    }
  }
  return new Response(new Uint8Array(await dobok(size, color, badge)), { headers });
}
