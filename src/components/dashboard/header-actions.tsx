import type { ReactNode } from "react";

/** Ações da tela, com quebra de linha em larguras menores. */
export function HeaderActions({ children }: { children: ReactNode }) {
  return (
    <div
      data-slot="header-actions"
      className="ml-auto flex w-full min-w-0 flex-wrap items-center gap-2 md:w-auto md:justify-end"
    >
      {children}
    </div>
  );
}
