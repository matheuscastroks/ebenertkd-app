import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ImageUploadInput } from "./image-upload-input";

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) => open ? children : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>
}));
vi.mock("@/components/ui/image-cropper", () => ({
  ImageCropper: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ImageCropperViewport: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ImageCropperImage: () => null,
  ImageCropperSelection: () => null,
  useImageCropperContext: () => ({ getCroppedImage: async () => new Blob(["cropped"], { type: "image/png" }) })
}));
vi.mock("@/components/ui/icons", () => ({}));

beforeEach(() => {
  vi.stubGlobal("DataTransfer", class {
    files: File[] = [];
    items = { add: (file: File) => this.files.push(file) };
  });
  URL.createObjectURL = vi.fn(() => "blob:crop");
  URL.revokeObjectURL = vi.fn();
});

describe("recorte antes do upload", () => {
  it("confirma o arquivo inteiro e preserva esse arquivo quando a próxima escolha é cancelada", () => {
    const changed = vi.fn();
    const { container } = render(<ImageUploadInput name="photo" aria-label="Foto" onChange={changed} />);
    const input = screen.getByLabelText("Foto") as HTMLInputElement;
    const file = new File(["original"], "original.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(changed).not.toHaveBeenCalled();
    expect(input.files).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Usar imagem inteira" }));
    expect(input.files?.[0]).toBe(file);
    expect(changed).toHaveBeenCalledTimes(1);
    fireEvent.change(input, { target: { files: [new File(["next"], "next.png", { type: "image/png" })] } });
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(container.querySelector<HTMLInputElement>("input")?.files?.[0]).toBe(file);
    expect(changed).toHaveBeenCalledTimes(1);
  });
  it("entrega o PNG exportado ao input usado pelo formulário", async () => {
    const changed = vi.fn();
    render(<ImageUploadInput name="photo" aria-label="Foto" onChange={changed} />);
    const input = screen.getByLabelText("Foto") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(["original"], "original.jpg", { type: "image/jpeg" })] } });
    fireEvent.click(screen.getByRole("button", { name: "Usar recorte" }));
    await vi.waitFor(() => expect(changed).toHaveBeenCalledTimes(1));
    expect(input.files?.[0].type).toBe("image/png");
    expect(input.files?.[0].name).toBe("imagem-recortada.png");
  });
});
