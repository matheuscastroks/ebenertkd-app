import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { EventCountdown } from "./event-countdown";

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("contagem de eventos", () => {
  it("não apresenta contagem para evento cancelado", () => {
    const { container } = render(<EventCountdown startsAt="2027-04-01T12:00:00Z" status="cancelled" />);
    expect(container).toBeEmptyDOMElement();
  });
  it("usa o dia de Brasília para exames sem horário", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-04-01T02:00:00Z"));
    render(<EventCountdown startsAt="2027-04-01T12:00:00Z" status="confirmed" />);
    expect(screen.getByRole("timer")).toHaveAttribute("aria-label", "Faltam 1 dias");
    expect(screen.queryByText("s", { exact: true })).not.toBeInTheDocument();
  });
  it("mostra é hoje durante o dia do exame", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-04-01T18:00:00Z"));
    render(<EventCountdown startsAt="2027-04-01T12:00:00Z" status="confirmed" />);
    expect(screen.getByText("É hoje")).toBeInTheDocument();
  });
  it("não confunde início do campeonato com encerramento", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-04-01T18:00:00Z"));
    render(<EventCountdown eventType="championship" startsAt="2027-04-01T12:00:00Z" status="registration_closed" />);
    expect(screen.getByText("Horário de início alcançado")).toBeInTheDocument();
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
  });
});
