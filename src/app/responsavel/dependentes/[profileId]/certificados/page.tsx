import { PortalShell } from "@/components/dashboard/portal-shell";
import { notFound } from "next/navigation";
import { CertificateList } from "@/features/exams/components/certificate-list";
import { listCertificates } from "@/features/exams/certificate-service";
import { DependentContext } from "@/features/families/components/dependent-context";
import { dependentSegments } from "@/features/families/paths";
import { requireCapability } from "@/lib/auth/session";
import { ROUTES } from "@/lib/navigation/routes";

export default async function DependentCertificatesPage({ params }: { params: Promise<{ profileId: string }> }) {
  const [guardian, { profileId }] = await Promise.all([requireCapability("guardian"), params]);
  const certificates = await listCertificates(guardian, profileId).catch(error => {
    if (error instanceof Error && error.message === "student_access_denied") notFound();
    throw error;
  });
  return <PortalShell profile={guardian} title="Certificados" subtitle="Certificados de graduação emitidos pela academia."
    back={{ label: "Família", href: ROUTES.guardian }} segments={dependentSegments(profileId)}>
    <DependentContext guardian={guardian} profileId={profileId} section="certificados" />
    <CertificateList certificates={certificates} />
  </PortalShell>;
}
