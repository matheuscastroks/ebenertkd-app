import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CopySharedLink } from "./copy-shared-link";

it("exibe o QR sob demanda e oferece cópia manual se o navegador negar acesso", async () => {
  const writeText = vi.fn().mockRejectedValue(new Error("Sem permissão"));
  const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  try {
    render(<CopySharedLink path="/compartilhar/teste" label="Copiar link" />);
    const toggle = screen.getByRole("button", { name: "QR Code" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(toggle);
    expect(screen.getByLabelText("QR Code do link compartilhado")).toBeVisible();
    fireEvent.click(toggle);
    expect(screen.queryByLabelText("QR Code do link compartilhado")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Copiar link" }));
    const url = new URL("/compartilhar/teste", window.location.origin).href;
    expect(await screen.findByLabelText("Copie o endereço")).toHaveValue(url);
    expect(writeText).toHaveBeenCalledWith(url);
  } finally {
    if (original) Object.defineProperty(navigator, "clipboard", original);
    else Reflect.deleteProperty(navigator, "clipboard");
  }
});
