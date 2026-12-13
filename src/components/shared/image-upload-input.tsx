"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ComponentProps, type Ref } from "react";
import { ImageCropper, ImageCropperViewport, ImageCropperImage, ImageCropperSelection, useImageCropperContext } from "@/components/ui/image-cropper";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function ExportCrop({ onAccept, maxBytes }: { onAccept: (file: File) => void; maxBytes: number }) {
  const cropper = useImageCropperContext();
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <div className="space-y-2">
    <Button type="button" disabled={busy} onClick={async () => {
      setBusy(true);
      setError("");
      try {
        const blob = await cropper.getCroppedImage({ type: "image/png", maxSize: { width: 2048, height: 2048 } });
        if (!alive.current) return;
        if (!(blob instanceof Blob)) throw new Error("Não foi possível recortar a imagem. Tente novamente.");
        if (blob.size > maxBytes) throw new Error("O recorte ultrapassa o limite de tamanho. Escolha uma área menor.");
        onAccept(new File([blob], "imagem-recortada.png", { type: blob.type }));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Não foi possível recortar a imagem.");
      } finally { setBusy(false); }
    }}>{busy ? "Preparando…" : "Usar recorte"}</Button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}

type Props = Omit<ComponentProps<typeof Input>, "type" | "ref"> & {
  ref?: Ref<HTMLInputElement>;
  aspectRatio?: number;
  maxBytes?: number;
};

/** Guarda o arquivo confirmado no input real, mantendo o envio e a validação do formulário. */
export function ImageUploadInput({ ref, aspectRatio, maxBytes = 5 * 1024 * 1024, onChange, onClick, ...props }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const previous = useRef<File | undefined>(undefined);
  const [selection, setSelection] = useState<{ file: File; url: string }>();
  const pending = selection?.file;
  const url = selection?.url ?? "";
  const [error, setError] = useState("");
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  function setPending(file?: File) {
    setSelection(file ? { file, url: URL.createObjectURL(file) } : undefined);
  }
  function setFile(file?: File) {
    const node = input.current;
    if (!node) return;
    const files = new DataTransfer();
    if (file) files.items.add(file);
    node.files = files.files;
  }
  function accept(file: File) {
    setFile(file);
    previous.current = file;
    const node = input.current!;
    onChange?.({ target: node, currentTarget: node } as ChangeEvent<HTMLInputElement>);
    setPending(undefined);
  }
  return <>
    <Input {...props} type="file" ref={(node) => {
      input.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }} onClick={(event) => {
      previous.current = event.currentTarget.files?.[0];
      onClick?.(event);
    }} onChange={(event) => {
      const file = event.target.files?.[0];
      setError("");
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        previous.current = file;
        onChange?.(event);
        return;
      }
      if (file.size > maxBytes) {
        setFile(previous.current);
        setError("A imagem ultrapassa o tamanho permitido.");
        return;
      }
      // O arquivo anterior continua no formulário até a confirmação do novo.
      setFile(previous.current);
      setPending(file);
    }} />
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Dialog open={Boolean(pending)} onOpenChange={(open) => { if (!open) setPending(undefined); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Ajustar imagem</DialogTitle>
          <DialogDescription>Arraste a seleção para recortar. Use as setas para mover e Alt com as setas para redimensionar.</DialogDescription>
        </DialogHeader>
        {url && pending && <ImageCropper key={url} aspectRatio={aspectRatio} translations={{
          rootLabel: "Recortar imagem", rootRoleDescription: "Editor de recorte",
          previewLoading: "Carregando imagem", selectionLabel: () => "Área de recorte",
          selectionRoleDescription: "Seleção", selectionInstructions: "Use as setas para mover e Alt com as setas para redimensionar.",
          selectionValueText: ({ x, y, width, height }) => `Posição ${x}, ${y}. Tamanho ${width} por ${height} pixels.`,
          previewDescription: () => "Ajuste a seleção para escolher a área da imagem."
        }}>
          <ImageCropperViewport>
            <ImageCropperImage src={url} alt="" className="max-h-[50dvh] w-auto max-w-full mx-auto" />
            <ImageCropperSelection />
          </ImageCropperViewport>
          <div className="relative z-10 mt-4 bg-background p-1"><ExportCrop maxBytes={maxBytes} onAccept={accept} /></div>
        </ImageCropper>}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => pending && accept(pending)}>Usar imagem inteira</Button>
          <Button type="button" variant="ghost" onClick={() => setPending(undefined)}>Cancelar</Button>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}
