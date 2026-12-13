import { getAcademyIdentity } from "@/features/academy/config-service";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";
import { createAppwriteAdminClient } from "@/lib/appwrite/server";

export async function GET(request: Request) {
  const { logo_file_id: fileId } = await getAcademyIdentity();
  if (fileId && /^logo-[a-f0-9]{30}$/.test(fileId)) {
    const headers = {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "X-Content-Type-Options": "nosniff",
      ETag: '"' + fileId + '"'
    };
    if (request.headers.get("if-none-match") === headers.ETag) return new Response(null, { status: 304, headers });
    try {
      const { storage } = createAppwriteAdminClient();
      const bytes = await storage.getFileDownload({ bucketId: APPWRITE_IDS.bucket, fileId });
      return new Response(bytes, { headers });
    } catch {
      // A marca padrão mantém o acesso disponível se o Storage ficar indisponível.
    }
  }
  return new Response(null, { status: 307, headers: { Location: "/api/academia/icone?size=96&dobok=1", "Cache-Control": "no-store" } });
}
