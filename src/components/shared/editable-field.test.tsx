import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EditableField } from "./editable-field";

vi.mock("@/components/ui/icons", () => ({
  Check: () => <svg />,
  Pencil: () => <svg />,
  X: () => <svg />
}));

function setup() {
  const { container } = render(
    <form>
      <EditableField id="name" name="name" label="Nome" defaultValue="Academia" maxLength={96} />
    </form>
  );
  const submittedValue = () => new FormData(container.querySelector("form")!).get("name");
  return { submittedValue };
}

describe("campo com edição inline", () => {
  it("envia somente o valor aplicado e preserva o anterior ao cancelar", async () => {
    const user = userEvent.setup();
    const { submittedValue } = setup();
    await user.click(screen.getByRole("button", { name: "Editar Nome" }));
    const input = await screen.findByRole("textbox", { name: "Nome" });
    await user.clear(input);
    await user.type(input, "Novo nome");
    expect(submittedValue()).toBe("Academia");
    await user.click(screen.getByRole("button", { name: "Cancelar edição de Nome" }));
    await waitFor(() => expect(screen.queryByRole("textbox", { name: "Nome" })).toBeNull());
    expect(submittedValue()).toBe("Academia");
    await user.click(screen.getByRole("button", { name: "Editar Nome" }));
    const reopened = await screen.findByRole("textbox", { name: "Nome" });
    await user.clear(reopened);
    await user.type(reopened, "Novo nome");
    await user.click(screen.getByRole("button", { name: "Aplicar Nome" }));
    await waitFor(() => expect(submittedValue()).toBe("Novo nome"));
  });
  it("aceita Enter para aplicar e Escape para cancelar", async () => {
    const user = userEvent.setup();
    const { submittedValue } = setup();
    await user.click(screen.getByRole("button", { name: "Editar Nome" }));
    const input = await screen.findByRole("textbox", { name: "Nome" });
    await user.clear(input);
    await user.type(input, "Primeiro{Enter}");
    await waitFor(() => expect(submittedValue()).toBe("Primeiro"));
    await user.click(screen.getByRole("button", { name: "Editar Nome" }));
    const second = await screen.findByRole("textbox", { name: "Nome" });
    await user.clear(second);
    await user.type(second, "Descartar{Escape}");
    await waitFor(() => expect(screen.queryByRole("textbox", { name: "Nome" })).toBeNull());
    expect(submittedValue()).toBe("Primeiro");
  });
});
