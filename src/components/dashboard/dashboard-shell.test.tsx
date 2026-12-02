import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/navigation")>(),
  usePathname: () => "/aluno/ficha",
}));

vi.mock("@/components/dashboard/active-sidebar", () => ({
  ActiveSidebar: () => <aside aria-label="Sidebar mock" />,
}));

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { NotificationCountProvider } from "@/components/dashboard/notification-nav-item";

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (String(url).includes("/api/notifications/inbox")) {
        return {
          ok: true,
          json: async () => ({
            items: [
              {
                notification: {
                  $id: "n1",
                  title: "Exame confirmado",
                  body: "Compareça às 9h com dobok.",
                  kind: "announcement",
                  audience: "all",
                  published_at: "2026-11-18T12:00:00Z",
                },
                recipient: { $id: "r1", read_at: null },
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({ count: 2 }) };
    })
  );
});

describe("DashboardShell", () => {
  it("mantém a navegação entre seções e o sino na mesma linha", () => {
    const { container } = render(
      <NotificationCountProvider initialCount={0}>
        <DashboardShell title="Ficha" subtitle="Cadastro" badge="Aluno" segments={[{ label: "Resumo", href: "/aluno/ficha" }, { label: "Saúde", href: "/aluno/ficha/saude" }]}>
          <p>Dados da ficha</p>
        </DashboardShell>
      </NotificationCountProvider>
    );
    const nav = screen.getByRole("navigation", { name: "Seções de Ficha" });
    expect(container.querySelector("main")).toContainElement(nav);
    const toolbar = container.querySelector("[data-slot='dashboard-toolbar']");
    expect(toolbar).toContainElement(nav);
    expect(toolbar?.lastElementChild).toBe(screen.getByRole("button", { name: "Avisos" }));
  });
  it("mantém o título acessível e exibe as ações na página", () => {
    const { container } = render(
      <NotificationCountProvider initialCount={2}>
        <DashboardShell
          title="Visão geral"
          subtitle="Resumo da academia"
          badge="Professor"
          headerActions={<button type="button">Nova turma</button>}
        >
          <p>Conteúdo principal</p>
        </DashboardShell>
      </NotificationCountProvider>
    );

    const header = container.querySelector("header");
    const main = container.querySelector("main[data-slot='dashboard-content']");

    expect(main).toHaveClass("bg-background", "md:overflow-y-auto");
    expect(main).not.toHaveClass("md:rounded-xl");
    expect(screen.getByRole("heading", { name: "Visão geral" }).closest(".sr-only")).toBeInTheDocument();
    expect(header).toContainElement(screen.getByRole("button", { name: "Nova turma" }));
    expect(header).toContainElement(screen.getByRole("button", { name: /Avisos, 2 não lidos/i }));
    expect(main).toContainElement(screen.getByText("Conteúdo principal"));
    expect(screen.queryByRole("button", { name: /toggle sidebar/i })).not.toBeInTheDocument();
  });

  it("abre o sheet de notificações ao clicar no sino no cabeçalho", async () => {
    const user = userEvent.setup();
    render(
      <NotificationCountProvider initialCount={2}>
        <DashboardShell title="Turmas" subtitle="Horários e chamadas" badge="Professor">
          <p>Lista de turmas</p>
        </DashboardShell>
      </NotificationCountProvider>
    );

    await user.click(screen.getByRole("button", { name: /Avisos, 2 não lidos/i }));

    expect(await screen.findByText("Exame confirmado")).toBeVisible();
    expect(screen.getByText("Compareça às 9h com dobok.")).toBeVisible();
  });
});
