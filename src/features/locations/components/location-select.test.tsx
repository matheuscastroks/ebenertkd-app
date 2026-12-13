import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { LocationSelect } from "./location-select";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

it("busca pelo endereço e envia apenas o nome do local escolhido", async () => {
  const { container } = render(
    <form>
      <LocationSelect locations={[
        { id: "a", name: "Centro", address: "Rua São José", created_at: "" },
        { id: "b", name: "Norte", address: "Rua das Flores", created_at: "" },
      ]} />
    </form>
  );
  const search = screen.getByRole("combobox");
  search.focus();
  fireEvent.input(search, { target: { value: "sao jose" } });
  fireEvent.keyDown(search, { key: "ArrowDown" });
  const result = await screen.findByRole("option", { name: /Centro/ }, { timeout: 5000 });
  expect(screen.queryByRole("option", { name: /Norte/ })).not.toBeInTheDocument();
  fireEvent.click(result);
  expect(new FormData(container.querySelector("form")!).getAll("location")).toEqual(["Centro"]);
});

it("preserva o endereço personalizado de uma turma ao editar", () => {
  const { container } = render(<form><LocationSelect defaultValue="Ginásio Leste" /></form>);
  const address = screen.getByLabelText("Endereço ou nome do local");
  expect(address).toHaveValue("Ginásio Leste");
  fireEvent.change(address, { target: { value: "Ginásio Sul" } });
  expect(new FormData(container.querySelector("form")!).getAll("location")).toEqual(["Ginásio Sul"]);
});
