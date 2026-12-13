import { Empty, EmptyContent, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import type { ReactNode } from "react";
import { Inbox } from "@/components/ui/icons";
import { Card, CardContent } from "@/components/ui/card";
import { AppIllustration } from "./app-illustration";
import type { IllustrationName } from "./illustration-catalog";

export function EmptyState({ title, description, action, icon, illustration }: { title: string; description: string; action?: ReactNode; icon?: ReactNode; illustration?: IllustrationName }) {
  return (
    <Card>
      <CardContent><Empty className="flex min-h-44 flex-col items-center justify-center gap-3 border-0 px-2 py-8 text-center">
        {illustration ? <AppIllustration name={illustration} context="empty" /> : <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          {icon ?? <Inbox className="size-5" aria-hidden="true" />}
        </div>}
        <EmptyHeader className="t-text-reveal max-w-md gap-1">
          <h2 className="font-medium">{title}</h2>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        {action ? <EmptyContent>{action}</EmptyContent> : null}
      </Empty></CardContent>
    </Card>
  );
}
