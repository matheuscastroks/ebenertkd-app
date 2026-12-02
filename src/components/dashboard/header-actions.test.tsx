import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeaderActions } from "@/components/dashboard/header-actions";

describe("HeaderActions", () => {
  it("permite quebrar as ações no celular e as alinha à direita no desktop", () => {
    const { container } = render(
      <HeaderActions>
        <button type="button">Fechamento mensal</button>
        <button type="button">Exportar CSV</button>
      </HeaderActions>
    );
    const wrapper = container.querySelector("[data-slot='header-actions']");
    expect(wrapper).toHaveClass("flex-wrap", "w-full", "ml-auto", "md:w-auto", "md:justify-end");
    expect(wrapper).toContainElement(screen.getByRole("button", { name: "Fechamento mensal" }));
    expect(wrapper).toContainElement(screen.getByRole("button", { name: "Exportar CSV" }));
  });
});
