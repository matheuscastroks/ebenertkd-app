import type { ReactNode } from "react";
import { AppIllustration } from "@/components/shared/app-illustration";
import type { IllustrationName } from "@/components/shared/illustration-catalog";
import { Card } from "@/components/ui/card";

export function IllustratedCard({ illustration, children, footer }: {
  illustration: IllustrationName;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Card size="sm" elevation="flat" className="h-full gap-3 p-3 sm:p-4">
      <div className="flex flex-1 items-start gap-3 sm:gap-4">
        <AppIllustration name={illustration} context="event" framed className="size-20 sm:size-24" />
        <div className="min-w-0 flex-1 space-y-2 [overflow-wrap:anywhere]">{children}</div>
      </div>
      {footer ? <div className="border-t border-border pt-3">{footer}</div> : null}
    </Card>
  );
}
