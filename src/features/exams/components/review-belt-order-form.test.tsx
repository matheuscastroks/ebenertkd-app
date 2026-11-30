import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import type { ExamParticipant } from "@/features/exams/types";

const mocks = vi.hoisted(() => ({ save: vi.fn(), refresh: vi.fn() }));
vi.mock("@/app/actions/exam-belt-orders", () => ({ reviewExamBeltOrderAction: mocks.save }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
import { ReviewBeltOrderForm } from "./review-belt-order-form";

const participant = { $id: "participant", event_id: "exam", belt_order_submitted_at: "2026-11-30T14:00:00.000+00:00" } as ExamParticipant;
beforeEach(() => { vi.resetAllMocks(); });

it("confirma sem redirecionar e atualiza os dados da tela", async () => {
  mocks.save.mockResolvedValue({ saved: true });
  const user = userEvent.setup();
  render(<ReviewBeltOrderForm participant={participant} />);
  await user.click(screen.getByRole("button", { name: "Conferir pedido" }));
  await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
  expect(mocks.save.mock.calls[0][1].get("operation")).toBe("confirm");
  expect(mocks.save.mock.calls[0][1].get("submitted_at")).toBe(participant.belt_order_submitted_at);
});

it("mantém o formulário utilizável e mostra a falha do pedido", async () => {
  mocks.save.mockResolvedValue({ error: "O pedido mudou. Confira novamente." });
  const user = userEvent.setup();
  render(<ReviewBeltOrderForm participant={participant} />);
  await user.click(screen.getByRole("button", { name: "Conferir pedido" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("O pedido mudou. Confira novamente.");
  expect(screen.getByRole("button", { name: "Conferir pedido" })).toBeEnabled();
  expect(mocks.refresh).not.toHaveBeenCalled();
});
