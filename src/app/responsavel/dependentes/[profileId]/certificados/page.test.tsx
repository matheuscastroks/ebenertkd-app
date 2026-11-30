import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import type { Profile } from "@/features/auth/types";

const mocks = vi.hoisted(() => ({ requireCapability: vi.fn(), list: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ requireCapability: mocks.requireCapability }));
vi.mock("@/features/exams/certificate-service", () => ({ listCertificates: mocks.list }));
vi.mock("next/navigation", () => ({ notFound: () => { throw Error("not-found"); } }));
vi.mock("@/components/dashboard/portal-shell", () => ({ PortalShell: ({ children }: { children: ReactNode }) => <main>{children}</main> }));
vi.mock("@/features/families/components/dependent-context", () => ({ DependentContext: () => null }));
import DependentCertificatesPage from "./page";

const guardian = { $id: "guardian", role: "guardian", capabilities: ["guardian"] } as Profile;
beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireCapability.mockResolvedValue(guardian);
  mocks.list.mockResolvedValue([]);
});

it("consulta os certificados do aluno escolhido com o responsável autenticado", async () => {
  render(await DependentCertificatesPage({ params: Promise.resolve({ profileId: "child" }) }));
  expect(mocks.requireCapability).toHaveBeenCalledWith("guardian");
  expect(mocks.list).toHaveBeenCalledWith(guardian, "child");
  expect(screen.getByText("Os certificados aparecerão após a emissão pelo professor.")).toBeInTheDocument();
});

it("recusa certificados de outra família", async () => {
  mocks.list.mockRejectedValue(new Error("student_access_denied"));
  await expect(DependentCertificatesPage({ params: Promise.resolve({ profileId: "other-child" }) })).rejects.toThrow("not-found");
});
