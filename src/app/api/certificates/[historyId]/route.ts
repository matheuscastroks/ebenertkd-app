import { getCurrentProfile } from "@/lib/auth/session";
import { loadCertificateForDownload } from "@/features/exams/certificate-service";
import { buildCertificatePdf } from "@/features/exams/certificate-pdf";

export async function GET(_request: Request, { params }: { params: Promise<{ historyId: string }> }) {
  const actor = await getCurrentProfile();
  if (!actor) return new Response("Entre para acessar o certificado.", { status: 401 });
  try {
    const { historyId } = await params;
    const record = await loadCertificateForDownload(actor, historyId);
    const bytes = await buildCertificatePdf(record);
    return new Response(Buffer.from(bytes), { headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="certificado-${record.$id}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff"
    } });
  } catch (error) {
    if (error instanceof Error && error.message === "certificate_unsupported_characters") {
      return new Response("A fonte do certificado não contém todos os caracteres destes dados. Solicite ao professor uma revisão do nome de impressão.", { status: 422 });
    }
    return new Response("Certificado não disponível.", { status: 404 });
  }
}
