import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { PortalFrame } from "@/components/dashboard/portal-frame";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/features/auth/types";
import { getStudentEvents } from "@/features/events/student-events-service";
import { getStudentExams } from "@/features/exams/student-exams-service";
import { listGuardianMinors } from "@/features/families/service";
import { getCurrentProfile } from "@/lib/auth/session";
import { adminEventPath, adminExamPath, guardianBillingPath, guardianEnrollmentPath, guardianEventPath, guardianExamsPath, ROUTES, studentEventPath } from "@/lib/navigation/routes";
import { parseSharedPath } from "@/lib/navigation/shared-links";

type SharedItem = Exclude<NonNullable<ReturnType<typeof parseSharedPath>>, { type: "matricula" | "indicacao" }>;

async function destinationFor(actor: Profile, profileId: string | undefined, item: SharedItem) {
  const billing = profileId ? guardianBillingPath(profileId) : ROUTES.studentBilling;
  if (item.type === "pagamentos") return billing;

  const query = "?compartilhado=" + encodeURIComponent(item.id);
  if (item.type === "evento") {
    const data = await getStudentEvents(actor, profileId, { eventId: item.id });
    const visible = [...data.open, ...data.upcoming, ...data.past].some(({ event }) => event.$id === item.id);
    return visible ? (profileId ? guardianEventPath(profileId, item.id) : studentEventPath(item.id)) : null;
  }
  if (item.type === "exame") {
    const data = await getStudentExams(actor, profileId);
    const visible = [...data.upcoming, ...data.past].some(({ event }) => event.$id === item.id);
    return visible ? (profileId ? guardianExamsPath(profileId) : ROUTES.studentExams) + query : null;
  }

  const [exams, events] = await Promise.all([getStudentExams(actor, profileId), getStudentEvents(actor, profileId)]);
  const charges = [
    ...[...exams.upcoming, ...exams.past].filter(({ event }) => event.$id === item.id).map(({ charge }) => charge?.$id),
    ...[...events.upcoming, ...events.past].filter(({ event }) => event.$id === item.id).flatMap(({ charge, federationCharge }) => [charge?.$id, federationCharge?.$id])
  ].filter((chargeId): chargeId is string => Boolean(chargeId));
  return charges.length ? billing + "?cobrancas=" + encodeURIComponent([...new Set(charges)].join(",")) : null;
}

const pageTitles = {
  evento: "Evento compartilhado",
  exame: "Exame de faixa compartilhado",
  pagamento: "Pagamento compartilhado",
  pagamentos: "Pagamentos"
} as const;

export default async function SharedLinkPage({ params }: { params: Promise<{ segments: string[] }> }) {
  const { segments } = await params;
  const path = "/compartilhar/" + segments.join("/");
  const item = parseSharedPath(path);
  if (!item) notFound();

  const actor = await getCurrentProfile();
  if (!actor) redirect("/?continuar=" + encodeURIComponent(path));
  if (item.type === "indicacao") {
    const query = "?indicacao=" + item.code;
    if (actor.role === "adult_student" && actor.capabilities.includes("student")) redirect(ROUTES.studentEnrollment + query);
    if (!actor.capabilities.includes("guardian")) notFound();
    const dependents = (await listGuardianMinors(actor)).filter(({ status }) => status === "active");
    if (dependents.length === 1) redirect(guardianEnrollmentPath(dependents[0].$id) + query);
    return (
      <PortalFrame profile={actor}>
        <PortalShell profile={actor} title="Indicação" subtitle={null}>
          <section className="space-y-3 rounded-xl bg-card p-5">
            <h2 className="font-semibold">Código de indicação</h2>
            <p className="font-mono">{item.code}</p>
            {dependents.length ? (
              <ul className="space-y-2">
                {dependents.map((dependent) => <li key={dependent.$id}><Link className="inline-flex min-h-11 items-center underline" href={guardianEnrollmentPath(dependent.$id) + query}>{dependent.full_name}</Link></li>)}
              </ul>
            ) : <Link className="inline-flex min-h-11 items-center underline" href={ROUTES.guardianDependents}>Cadastrar dependente</Link>}
          </section>
        </PortalShell>
      </PortalFrame>
    );
  }
  if (item.type === "matricula") {
    if (!item.profileId && actor.role === "adult_student" && actor.capabilities.includes("student")) {
      redirect(ROUTES.studentEnrollment);
    }
    if (item.profileId && actor.capabilities.includes("guardian")) {
      const linked = await listGuardianMinors(actor);
      if (linked.some((profile) => profile.$id === item.profileId && profile.status === "active")) {
        redirect(guardianEnrollmentPath(item.profileId));
      }
    }
    notFound();
  }
  if (actor.role === "admin") {
    if (item.type === "evento") redirect(adminEventPath(item.id));
    if (item.type === "exame") redirect(adminExamPath(item.id));
    redirect(ROUTES.adminBilling);
  }

  const financial = item.type === "pagamento" || item.type === "pagamentos";
  const targets: { profileId?: string; label: string }[] = [];
  if (actor.capabilities.includes("student") && (!financial || actor.role !== "minor_student")) {
    targets.push({ label: actor.capabilities.includes("guardian") ? "Meu perfil" : actor.full_name?.trim() || "Meu perfil" });
  }
  if (actor.role !== "minor_student" && actor.capabilities.includes("guardian")) {
    const linked = await listGuardianMinors(actor);
    targets.push(...linked.filter((profile) => profile.status === "active").map((profile, index) => ({ profileId: profile.$id, label: profile.full_name?.trim() || `Dependente ${index + 1}` })));
  }

  const destinations = (await Promise.all(targets.map(async (target) => ({
    label: target.label,
    href: await destinationFor(actor, target.profileId, item)
  })))).filter((destination): destination is { label: string; href: string } => destination.href !== null);

  if (destinations.length === 1) redirect(destinations[0].href);

  return (
    <PortalFrame profile={actor}>
    <PortalShell profile={actor} title={pageTitles[item.type]} subtitle={null}>
      <section className="max-w-xl space-y-4 rounded-xl bg-card p-5">
        {destinations.length > 0 ? (
          <>
            <h2 className="font-semibold">Escolha o aluno</h2>
            <p className="text-sm text-muted-foreground">Selecione de quem você quer ver {financial ? "os pagamentos" : item.type === "exame" ? "o exame de faixa" : "o evento"}.</p>
            <ul className="space-y-2">
              {destinations.map(({ label, href }) => (
                <li key={href}><Button asChild variant="outline" className="min-h-11 w-full justify-start"><Link href={href}>{label}</Link></Button></li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h2 className="font-semibold">Link indisponível para esta conta</h2>
            <p className="text-sm text-muted-foreground">
              {financial && actor.role === "minor_student"
                ? "Peça ao seu responsável para abrir este link com a conta dele."
                : financial
                  ? "As cobranças aparecem aqui assim que forem geradas para você ou para um dependente vinculado."
                  : "Confira se você entrou com a conta que recebeu o convite ou fale com o professor."}
            </p>
          </>
        )}
      </section>
    </PortalShell>
    </PortalFrame>
  );
}
