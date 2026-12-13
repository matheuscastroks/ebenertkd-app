import { StudentEventPage } from "@/features/events/components/student-event-page";
import { requireCapability } from "@/lib/auth/session";

export default async function Page({ params, searchParams }: {
  params: Promise<{ profileId: string; eventId: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const [actor, { profileId, eventId }, feedback] = await Promise.all([requireCapability("guardian"), params, searchParams]);
  return <StudentEventPage actor={actor} profileId={profileId} eventId={eventId} feedback={feedback} />;
}
