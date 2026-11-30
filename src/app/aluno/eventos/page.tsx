import { Suspense } from "react";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { InlineRowsSkeleton } from "@/components/skeletons";
import type { Profile } from "@/features/auth/types";
import { EventFeedback } from "@/features/events/components/event-feedback";
import { StudentEventsView } from "@/features/events/components/student-events-view";
import { getStudentEvents } from "@/features/events/student-events-service";
import { requireCapability } from "@/lib/auth/session";
import { toClientData } from "@/lib/client-data";
import { ROUTES } from "@/lib/navigation/routes";

async function StudentEventsContent({ profile, shared }: { profile: Profile; shared?: string }) {
  const data = await getStudentEvents(profile);
  return (
    <StudentEventsView
      hasStudent={Boolean(data.student)}
      studentProfileId={profile.$id}
      returnTo={ROUTES.studentEvents}
      billingHref={ROUTES.studentBilling}
      examsHref={ROUTES.studentExams}
      enrollmentHref={ROUTES.studentEnrollment}
      showFinancial={data.showFinancial}
      viewer={data.minorSelf ? { kind: "minor" } : { kind: "self" }}
      open={toClientData(shared ? data.open.filter(({ event }) => event.$id === shared) : data.open)}
      upcoming={toClientData(shared ? data.upcoming.filter(({ event }) => event.$id === shared) : data.upcoming)}
      past={toClientData(shared ? data.past.filter(({ event }) => event.$id === shared) : data.past)}
    />
  );
}

export default async function StudentEventsPage({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string; compartilhado?: string }> }) {
  const [profile, query] = await Promise.all([requireCapability("student"), searchParams]);

  return (
    <PortalShell profile={profile} title="Eventos" subtitle="Campeonatos, aulões, seminários e confraternizações da academia.">
      <div className="w-full min-w-0">
        <EventFeedback ok={query.ok} erro={query.erro} />
        <Suspense fallback={<InlineRowsSkeleton rows={3} label="Carregando eventos…" />}>
          <StudentEventsContent profile={profile} shared={query.compartilhado} />
        </Suspense>
      </div>
    </PortalShell>
  );
}
