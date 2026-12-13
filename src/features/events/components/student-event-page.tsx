import { notFound } from "next/navigation";
import { PortalShell } from "@/components/dashboard/portal-shell";
import type { Profile } from "@/features/auth/types";
import { DependentContext } from "@/features/families/components/dependent-context";
import { dependentSegments } from "@/features/families/paths";
import { getStudentEvents } from "@/features/events/student-events-service";
import { toClientData } from "@/lib/client-data";
import { guardianBillingPath, guardianEnrollmentPath, guardianEventPath, guardianEventsPath, ROUTES, studentEventPath } from "@/lib/navigation/routes";
import { EventFeedback } from "./event-feedback";
import { StudentEventDetails } from "./student-events-view";

export async function StudentEventPage({ actor, profileId, eventId, feedback }: {
  actor: Profile;
  profileId?: string;
  eventId: string;
  feedback: { ok?: string; erro?: string };
}) {
  if (!/^[\w.-]{1,36}$/.test(eventId)) notFound();
  const data = await getStudentEvents(actor, profileId, { eventId, includeConfirmedStudents: true }).catch((error: unknown) => {
    if (error instanceof Error && error.message === "student_access_denied") notFound();
    throw error;
  });
  const item = data.open.find(({ event }) => event.$id === eventId);
  const upcoming = data.upcoming.filter(({ event }) => event.$id === eventId);
  const past = data.past.filter(({ event }) => event.$id === eventId);
  const event = item?.event ?? upcoming[0]?.event ?? past[0]?.event;
  if (!event) notFound();

  return (
    <PortalShell
      profile={actor}
      title="Evento"
      subtitle={event.title}
      back={{ label: "Eventos", href: profileId ? guardianEventsPath(profileId) : ROUTES.studentEvents }}
      segments={profileId ? dependentSegments(profileId) : undefined}
    >
      {profileId ? <DependentContext guardian={actor} profileId={profileId} section="eventos" /> : null}
      <EventFeedback ok={feedback.ok} erro={feedback.erro} />
      <StudentEventDetails event={event} item={toClientData(item)} props={{
        studentProfileId: data.profile.$id,
        returnTo: profileId ? guardianEventPath(profileId, eventId) : studentEventPath(eventId),
        billingHref: profileId ? guardianBillingPath(profileId) : ROUTES.studentBilling,
        enrollmentHref: profileId ? guardianEnrollmentPath(profileId) : ROUTES.studentEnrollment,
        showFinancial: data.showFinancial,
        viewer: profileId ? { kind: "guardian", dependentName: data.profile.full_name } : data.minorSelf ? { kind: "minor" } : { kind: "self" },
        upcoming: toClientData(upcoming),
        past: toClientData(past),
      }} />
    </PortalShell>
  );
}
