import type { ReactNode } from "react";
import { PortalFrame } from "@/components/dashboard/portal-frame";
import { requireProfile } from "@/lib/auth/session";

export default async function CertificatesLayout({ children }: { children: ReactNode }) {
  const profile = await requireProfile();
  return <PortalFrame profile={profile}>{children}</PortalFrame>;
}
