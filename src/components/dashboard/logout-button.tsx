"use client";

import { useFormStatus } from "react-dom";
import { prepareLogout } from "@/features/auth/logout-cleanup";
import { logoutAction } from "@/app/actions/auth";
import { LogoutIcon } from "@/components/ui/logout";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useRef } from "react";

async function logoutWithCleanup() { await logoutAction(await prepareLogout()); }

export function LogoutButton({
  compact = false,
  variant = "default",
}: {
  compact?: boolean;
  variant?: "default" | "menu-item";
}) {
  return <form action={logoutWithCleanup} className={variant === "menu-item" ? "w-full" : undefined}><LogoutSubmit compact={compact} variant={variant} /></form>;
}

function LogoutSubmit({ compact, variant }: { compact: boolean; variant: "default" | "menu-item" }) {
  const { pending } = useFormStatus();
  const submitRef = useRef<HTMLButtonElement>(null);
  if (variant === "menu-item") {
    return (
      <>
        <button ref={submitRef} type="submit" hidden />
        <DropdownMenuItem
          disabled={pending}
          onSelect={(event) => {
            event.preventDefault();
            submitRef.current?.form?.requestSubmit();
          }}
          className="min-h-11 cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
        >
          <LogoutIcon className="size-4" aria-hidden="true" />
          <span>{pending ? "Saindo…" : "Sair da conta"}</span>
        </DropdownMenuItem>
      </>
    );
  }

  return (
    <>
      <Button disabled={pending} type="submit" variant={compact ? "ghost" : "outline"} size={compact ? "icon-sm" : "default"} aria-label={compact ? "Sair" : undefined}>
        {compact ? <LogoutIcon aria-hidden="true" /> : "Sair"}
      </Button>
    </>
  );
}
