import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppIllustration } from "./app-illustration";
import { EmptyState } from "./empty-state";

describe("illustrated content", () => {
  it("renders decorative art inline alongside the accessible actions", () => {
    const { container } = render(<EmptyState illustration="empty-agenda" title="Sem eventos" description="Volte depois." action={<button>Ver agenda</button>} />);
    expect(container.querySelector('[data-illustration="empty-agenda"][aria-hidden="true"] svg')).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sem eventos" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Ver agenda" })).toBeVisible();
  });
  it("reserves dimensions and softens locked achievements", () => {
    const { container } = render(<AppIllustration name="achievement-first-lesson" context="achievement" subdued />);
    expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 128 128");
    expect(container.innerHTML).toContain("var(--primary)");
    expect(container.firstChild).toHaveClass("grayscale");
  });
  it("preserves custom icons for existing empty states", () => {
    render(<EmptyState icon={<span data-testid="existing-icon" />} title="Sem itens" description="Ainda não há itens." />);
    expect(screen.getByTestId("existing-icon")).toBeVisible();
  });
});
