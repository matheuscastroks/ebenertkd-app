import type { ReactNode } from "react";
import type { AppSidebarNavItem } from "@/components/dashboard/app-sidebar";
import { ActiveSidebar } from "@/components/dashboard/active-sidebar";
import {
  NotificationCountProvider,
  NotificationHeaderButton,
} from "@/components/dashboard/notification-nav-item";
import { HeaderActions } from "@/components/dashboard/header-actions";
import { BackLink, NavItemsProvider, ScreenSegments, SectionSegments, SegmentContent, type BackTarget } from "@/components/dashboard/section-nav";
import type { NavSegment } from "@/lib/navigation/routes";
import type { AppCapability } from "@/lib/auth/auth-utils";
import { SidebarProvider } from "@/components/ui/sidebar";

import { MobileBottomNav } from "@/components/dashboard/mobile-bottom-nav";
import { MobileGestureDetector } from "@/components/dashboard/mobile-gesture-detector";
import { PageTransition } from "@/components/dashboard/page-transition";

type DashboardShellProps = {
  title: ReactNode;
  subtitle: ReactNode;
  badge: string;
  /** Tela de detalhe (pilha): mostra "‹ label" acima do título e esconde os segmentos. */
  back?: BackTarget;
  /** Segmentos próprios da tela da pilha; aparecem mesmo com `back`. */
  segments?: NavSegment[];
  help?: ReactNode;
  headerActions?: ReactNode;
  children: ReactNode;
};

type DashboardFrameProps = Pick<DashboardShellProps, "badge" | "children"> & {
  profileName: string;
  profileEmail?: string;
  role?: string;
  capabilities?: AppCapability[];
  avatarUrl?: string;
  avatarSex?: "feminino" | "masculino" | null;
  navItems: AppSidebarNavItem[];
  unreadNotifications?: number;
};

export function DashboardFrame({
  badge,
  profileName,
  profileEmail,
  role,
  capabilities,
  avatarUrl,
  avatarSex,
  navItems,
  unreadNotifications,
  children,
}: DashboardFrameProps) {
  const initialNotificationCount =
    unreadNotifications ??
    navItems.find((item) => item.icon === "notifications")?.badge ??
    0;

  return (
    <SidebarProvider open={true} className="md:h-svh md:overflow-hidden">
      <NotificationCountProvider initialCount={initialNotificationCount}>
        <ActiveSidebar
          badge={badge}
          navItems={navItems}
          profileName={profileName}
          profileEmail={profileEmail}
          role={role}
          capabilities={capabilities}
          avatarUrl={avatarUrl}
          avatarSex={avatarSex}
        />
        <NavItemsProvider items={navItems}>
          <PageTransition>{children}</PageTransition>
        </NavItemsProvider>
        <MobileBottomNav navItems={navItems} />
        <MobileGestureDetector />
      </NotificationCountProvider>
    </SidebarProvider>
  );
}

export function DashboardShell({
  title,
  subtitle,
  back,
  segments,
  help,
  headerActions,
  children,
}: DashboardShellProps) {
  return (
    <main
      data-slot="dashboard-content"
      className="min-h-0 min-w-0 flex-1 bg-background md:overflow-y-auto"
    >
      <div className="dashboard-shell-layout relative mx-auto w-full max-w-[92rem] flex min-w-0 flex-col gap-4 px-4 pt-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:gap-6 md:px-6 md:pt-4 md:pb-8">
        <div className="sr-only">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <header data-slot="dashboard-header" className="flex min-w-0 flex-col gap-2">
          <div data-slot="dashboard-toolbar" className="flex min-w-0 items-center justify-between gap-3">
            <div data-slot="dashboard-toolbar-leading" className="min-w-0 flex-1">
              {segments ? (
                <ScreenSegments label={typeof title === "string" ? `Seções de ${title}` : "Seções da tela"} segments={segments} />
              ) : back ? <BackLink {...back} /> : <SectionSegments />}
            </div>
            {help}
            <NotificationHeaderButton className="size-11" />
          </div>
          {(segments && back) || headerActions ? (
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              {segments && back ? <BackLink {...back} /> : null}
              {headerActions ? <HeaderActions>{headerActions}</HeaderActions> : null}
            </div>
          ) : null}
        </header>
        <div data-slot="dashboard-body" className="min-w-0">
          <SegmentContent segments={segments}>{children}</SegmentContent>
        </div>
      </div>
    </main>
  );
}
