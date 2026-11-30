import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import type { Profile } from "@/features/auth/types";

const mocks = vi.hoisted(() => ({ actor: {} as Profile, linked: [] as Profile[], redirect: vi.fn() }));
vi.mock("next/navigation", () => ({ notFound: () => { throw Error("not-found"); }, redirect: (path: string) => { mocks.redirect(path); throw Error("redirect"); } }));
vi.mock("@/lib/auth/session", () => ({ getCurrentProfile: async () => mocks.actor }));
vi.mock("@/features/families/service", () => ({ listGuardianMinors: async () => mocks.linked }));
vi.mock("@/features/events/student-events-service", () => ({ getStudentEvents: vi.fn() }));
vi.mock("@/features/exams/student-exams-service", () => ({ getStudentExams: vi.fn() }));
vi.mock("@/components/dashboard/portal-shell", () => ({ PortalShell: ({ children }: { children: ReactNode }) => <main>{children}</main> }));
vi.mock("@/components/dashboard/portal-frame", () => ({ PortalFrame: ({ children }: { children: ReactNode }) => <><nav aria-label="Navegação do portal" />{children}</> }));
import SharedLinkPage from "./page";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.actor = { $id: "guardian", full_name: "Pessoa responsável", role: "guardian", capabilities: ["guardian"] } as Profile;
  mocks.linked = [
    { $id: "child-a", full_name: "Aluno A", status: "active" },
    { $id: "child-b", full_name: "Aluno B", status: "active" }
  ] as Profile[];
});

it("identifica cada aluno e mantém a navegação do portal na escolha", async () => {
  render(await SharedLinkPage({ params: Promise.resolve({ segments: ["pagamentos"] }) }));
  expect(screen.getByRole("navigation", { name: "Navegação do portal" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Aluno A" })).toHaveAttribute("href", "/responsavel/dependentes/child-a/financeiro");
  expect(screen.getByRole("link", { name: "Aluno B" })).toHaveAttribute("href", "/responsavel/dependentes/child-b/financeiro");
});

it("abre diretamente quando só existe um aluno disponível", async () => {
  mocks.linked = mocks.linked.slice(0, 1);
  await expect(SharedLinkPage({ params: Promise.resolve({ segments: ["pagamentos"] }) })).rejects.toThrow("redirect");
  expect(mocks.redirect).toHaveBeenCalledWith("/responsavel/dependentes/child-a/financeiro");
});

it("não apresenta opções vazias quando o cadastro está sem nome", async () => {
  mocks.linked = mocks.linked.map(profile => ({ ...profile, full_name: " " }));
  render(await SharedLinkPage({ params: Promise.resolve({ segments: ["pagamentos"] }) }));
  expect(screen.getByRole("link", { name: "Dependente 1" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Dependente 2" })).toBeInTheDocument();
});

it("preserva a restrição financeira do menor com navegação disponível", async () => {
  mocks.actor = { ...mocks.actor, role: "minor_student", capabilities: ["student"] };
  render(await SharedLinkPage({ params: Promise.resolve({ segments: ["pagamentos"] }) }));
  expect(screen.getByRole("navigation", { name: "Navegação do portal" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Link indisponível para esta conta" })).toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});
