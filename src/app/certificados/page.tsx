import Link from "next/link";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { Button } from "@/components/ui/button";
import { requireProfile } from "@/lib/auth/session";
import { listCertificates } from "@/features/exams/certificate-service";
import { listGuardianMinors } from "@/features/families/service";
import { CertificateList } from "@/features/exams/components/certificate-list";
import { guardianCertificatesPath } from "@/lib/navigation/routes";

export default async function MyCertificatesPage({ searchParams }: { searchParams: Promise<{ aluno?: string }> }) {
  const [actor, query] = await Promise.all([requireProfile(), searchParams]);
  const chooseDependent = actor.role === "guardian" && !query.aluno;
  const dependents = chooseDependent ? await listGuardianMinors(actor) : [];
  const certificates = chooseDependent ? [] : await listCertificates(actor, query.aluno);
  return <PortalShell profile={actor} title="Certificados" subtitle="Certificados de graduação emitidos pela academia.">
    <div className="space-y-3">
      {chooseDependent ? <><h2 className="font-semibold">De quem você quer ver os certificados?</h2>{dependents.map(person => <Button asChild key={person.$id} variant="outline"><Link href={guardianCertificatesPath(person.$id)}>{person.full_name}</Link></Button>)}</> : <CertificateList certificates={certificates} />}
    </div>
  </PortalShell>;
}
