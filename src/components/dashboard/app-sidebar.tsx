"use client";

import { useAcademyBrand } from "@/components/academy-config-provider";
import { AcademyDivider } from "@/components/academy-divider";
import Link from "next/link";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { ChevronDown } from "@/components/ui/icons";
import { NAV_ICONS } from "@/lib/navigation/nav-icons";
import type { AnimatedIconHandle } from "@/lib/use-parent-hover-animation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar
} from "@/components/ui/sidebar";
import { AccountMenu } from "@/components/dashboard/account-menu";
import { GlobalSearch } from "@/components/dashboard/global-search";
import type { AppCapability } from "@/lib/auth/auth-utils";
import type { SidebarNavItem } from "@/lib/navigation/routes";

export type AppSidebarNavItem = SidebarNavItem;

function NavigationItem({ item, expanded = false, onToggle, currentSegment }: {
  item: AppSidebarNavItem;
  expanded?: boolean;
  onToggle?: () => void;
  currentSegment?: { href: string; detail: boolean };
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  const Icon = NAV_ICONS[item.icon ?? "dashboard"];
  const iconRef = useRef<AnimatedIconHandle>(null);
  const submenuId = useId();
  const segments = item.segments ?? [];
  const hasSubmenu = segments.length > 1 && onToggle !== undefined;
  const handleNavClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const icon = <Icon ref={iconRef} aria-hidden="true" className="size-4 shrink-0 md:size-5" strokeWidth={2} />;
  const label = <span className="min-w-0 flex-1 truncate text-sm font-medium md:text-base">{item.label}</span>;

  return (
    <SidebarMenuItem
      className={hasSubmenu ? "t-sidebar-disclosure" : undefined}
      data-open={hasSubmenu ? expanded : undefined}
      onMouseEnter={() => iconRef.current?.startAnimation()}
      onMouseLeave={() => iconRef.current?.stopAnimation()}
    >
      {hasSubmenu ? (
        <>
          <SidebarMenuButton type="button" isActive={item.active} aria-expanded={expanded} aria-controls={submenuId} onClick={onToggle}>
            {icon}
            {label}
            {item.badge ? (
              <span className="text-xs tabular-nums text-muted-foreground" aria-label={`${item.badge} pendente${item.badge === 1 ? "" : "s"}`}>{item.badge}</span>
            ) : null}
            <span className="t-sidebar-disclosure-chevron inline-flex">
              <ChevronDown aria-hidden="true" className="size-4!" />
            </span>
          </SidebarMenuButton>
          <div id={submenuId} className="t-sidebar-disclosure-panel" inert={!expanded} aria-hidden={!expanded}>
            <div className="min-h-0 overflow-hidden">
              <SidebarMenuSub className="my-1">
                {segments.map((segment) => {
                  const active = currentSegment?.href === segment.href;
                  return (
                    <SidebarMenuSubItem key={segment.href}>
                      <SidebarMenuSubButton asChild isActive={active} className="min-h-9 group-data-[mobile=true]/mobile-sidebar:min-h-11">
                        <Link href={segment.href} onClick={handleNavClick} aria-current={active ? (currentSegment.detail ? "location" : "page") : undefined}>
                          <span>{segment.label}</span>
                        </Link>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  );
                })}
              </SidebarMenuSub>
            </div>
          </div>
        </>
      ) : (
        <SidebarMenuButton asChild isActive={item.active} tooltip={item.label}>
          <Link href={item.href} onClick={handleNavClick} aria-current={item.active ? "page" : undefined}>
            {icon}
            {label}
          </Link>
        </SidebarMenuButton>
      )}
      {!hasSubmenu && item.badge ? (
        <SidebarMenuBadge aria-label={`${item.badge} pendente${item.badge === 1 ? "" : "s"}`}>
          {item.badge}
        </SidebarMenuBadge>
      ) : null}
    </SidebarMenuItem>
  );
}

function SidebarNavigation({ items, currentSegment }: {
  items: AppSidebarNavItem[];
  currentSegment?: { href: string; detail: boolean };
}) {
  const [expandedHref, setExpandedHref] = useState<string>();
  const groups = Array.from(new Set(items.map((item) => item.group ?? "Principal")));

  return (
    <SidebarContent className="gap-0">
      {groups.map((group, index) => (
        <SidebarGroup key={group} role="group" aria-label={group} className="py-2 md:py-2.5">
          <SidebarGroupLabel className={index === 0 && group === "Principal" ? "sr-only" : undefined}>{group}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.filter((item) => (item.group ?? "Principal") === group).map((item) => (
                <NavigationItem
                  key={item.href}
                  item={item}
                  expanded={expandedHref === item.href}
                  currentSegment={item.active ? currentSegment : undefined}
                  onToggle={() => setExpandedHref((href) => href === item.href ? undefined : item.href)}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </SidebarContent>
  );
}

export function AppSidebar({
  badge,
  navItems,
  profileName,
  profileEmail,
  role,
  capabilities,
  avatarUrl,
  avatarSex,
  currentSegment
}: {
  badge: string;
  navItems: AppSidebarNavItem[];
  profileName: string;
  profileEmail?: string;
  role?: string;
  capabilities?: AppCapability[];
  avatarUrl?: string;
  avatarSex?: "feminino" | "masculino" | null;
  currentSegment?: { href: string; detail: boolean };
}) {
  const { shortName, logoUrl } = useAcademyBrand();
  const sidebarItems = navItems.filter((item) => item.icon !== "notifications" && item.group !== "Rodapé");
  const footerItems = navItems.filter((item) => item.group === "Rodapé");
  return (
    <Sidebar variant="inset">
      <SidebarHeader className="px-3 pb-2 pt-4 group-data-[mobile=true]/mobile-sidebar:px-4 group-data-[mobile=true]/mobile-sidebar:pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2.5">
          <Image src={logoUrl ?? "/brand-icon.png"} alt="" width={36} height={36} unoptimized className="size-9 shrink-0 object-contain group-data-[mobile=true]/mobile-sidebar:size-11" />
          <div className="min-w-0 flex-1">
            <p className="font-display break-words text-base font-semibold leading-5 tracking-tight">{shortName}</p>
            <p className="text-xs leading-4 text-muted-foreground group-data-[mobile=true]/mobile-sidebar:text-sm group-data-[mobile=true]/mobile-sidebar:leading-5">{badge}</p>
          </div>
        </div>
        <AcademyDivider />
        <div className="mt-1">
          <GlobalSearch role={role} capabilities={capabilities} navItems={navItems} />
        </div>
      </SidebarHeader>

      <SidebarNavigation items={sidebarItems} currentSegment={currentSegment} />

      <SidebarFooter className="group-data-[mobile=true]/mobile-sidebar:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {footerItems.length ? (
          <SidebarMenu>
            {footerItems.map((item) => <NavigationItem key={item.href} item={item} />)}
          </SidebarMenu>
        ) : null}
        <AccountMenu
          name={profileName}
          badge={badge}
          email={profileEmail}
          role={role}
          avatarUrl={avatarUrl}
          avatarSex={avatarSex}
        />
      </SidebarFooter>
    </Sidebar>
  );
}
