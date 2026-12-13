"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useAcademyBrand } from "@/components/academy-config-provider";
import { Button } from "@/components/ui/button";
import { ImageUploadInput } from "@/components/shared/image-upload-input";
import { Input } from "@/components/ui/input";
import { brandPalette } from "../brand-theme";
import { logoColors } from "../logo-colors";
import { isHexColor } from "../validators";
import { ConfigField } from "./config-field";

async function readColors(source: Blob) {
  const bitmap = await createImageBitmap(source);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error();
    ctx.drawImage(bitmap, 0, 0, 96, 96);
    return logoColors(ctx.getImageData(0, 0, 96, 96).data);
  } finally {
    bitmap.close();
  }
}

export function BrandPicker({ initial, error, logoError }: { initial: string; error?: string; logoError?: string }) {
  const { logoUrl } = useAcademyBrand();
  const [remove, setRemove] = useState(false);
  const [image, setImage] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const defaultLogo = "/api/academia/icone?size=96&dobok=1";
  const hasLogo = logoUrl?.startsWith("/api/academia/logo?");
  const source = remove ? defaultLogo : logoUrl ?? defaultLogo;
  const [color, setColor] = useState(initial);
  const [colors, setColors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const request = useRef(0);
  const preview = isHexColor(color) ? color : initial;

  async function suggest(source: string | File) {
    const id = ++request.current;
    setNotice("Lendo as cores…");
    setColors([]);
    try {
      const file = typeof source === "string" ? await (await fetch(source)).blob() : source;
      if (file.size > 5 * 1024 * 1024 || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error();
      const palette = await readColors(file);
      if (id !== request.current) return;
      if (typeof source !== "string") {
        setImage(URL.createObjectURL(file));
        if (palette.length) setColor(palette[0]);
      }
      setColors(palette);
      setNotice(palette.length ? "" : "Não encontramos cores visíveis. Escolha uma cor manualmente.");
    } catch {
      if (id === request.current) {
        if (input.current) input.current.value = "";
        setImage(undefined);
        setColors([]);
        setNotice("Não foi possível ler a imagem. Use PNG, JPEG ou WebP de até 5 MB.");
      }
    }
  }

  useEffect(() => {
    if (!input.current?.files?.length) void suggest(source);
  }, [source]);
  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image);
  }, [image]);

  return <div className="grid min-w-0 gap-5">
    <div className="flex min-w-0 items-center gap-3">
      <Image src={image ?? source} alt="Logo da academia" width={72} height={72} unoptimized className="size-16 shrink-0 rounded-lg bg-white object-contain p-1" />
      <div className="min-w-0 flex-1">
        <Button type="button" variant="outline" className="min-h-11" onClick={() => input.current?.click()}>
          Trocar logo
        </Button>
        <ImageUploadInput ref={input} name="logo" id="logo-palette" aria-label="Logo da academia" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => {
          const file = e.target.files?.[0];
          setRemove(false);
          setImage(undefined);
          void suggest(file ?? logoUrl ?? defaultLogo);
        }} />
        <input type="hidden" name="remove_logo" value={remove ? "yes" : "no"} />
        <p className="mt-2 text-sm text-muted-foreground" role="status">{notice || "PNG, JPEG ou WebP até 5 MB. A logo ficará pública no login."}</p>
        {logoError && <p role="alert" className="text-sm text-destructive">{logoError}</p>}
        {(image || hasLogo) && <Button type="button" variant="link" className="px-0" onClick={() => {
          if (input.current) input.current.value = "";
          setImage(undefined);
          setColor(initial);
          if (image) void suggest(source);
          else setRemove(!remove);
        }}>{image ? "Desfazer troca" : remove ? "Manter logo atual" : "Usar logo padrão"}</Button>}
      </div>
    </div>
    <div className="flex flex-wrap items-end gap-4">
      <ConfigField id="theme_color" label="Cor do aplicativo" error={error} className="w-full sm:w-52">
        <div className="flex gap-2">
          <input type="color" aria-label="Escolher cor de destaque" value={preview} onChange={(e) => setColor(e.target.value)} className="size-11 shrink-0 cursor-pointer rounded-lg bg-muted p-1" />
          <Input id="theme_color" name="theme_color" value={color} onChange={(e) => setColor(e.target.value)} maxLength={7} pattern="#[a-fA-F0-9]{6}" required className="font-mono" />
        </div>
      </ConfigField>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Sugestões da logo">
        {colors.map((hex) => <button type="button" key={hex} aria-label={"Usar " + hex} title={hex} aria-pressed={color.toLowerCase() === hex}
          className="size-11 rounded-lg border border-border outline-offset-2 focus-visible:outline-2 aria-pressed:ring-2 aria-pressed:ring-foreground aria-pressed:ring-offset-2 aria-pressed:ring-offset-card"
          style={{ backgroundColor: hex }} onClick={() => setColor(hex)} />)}
      </div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {[false, true].map((dark) => {
        const palette = brandPalette(preview, dark);
        return <div key={String(dark)} className="rounded-xl border p-4" style={{ background: dark ? "#202024" : "#fff", color: dark ? "#fff" : "#151519" }}>
          <p className="mb-3 text-xs font-medium">{dark ? "Tema escuro" : "Tema claro"}</p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold" style={{ color: palette["--primary-text"] }}>Próximo treino</span>
            <span className="rounded-lg px-3 py-2 text-sm font-semibold" style={{ background: palette["--primary"], color: palette["--primary-foreground"] }}>Ver agenda</span>
          </div>
        </div>;
      })}
    </div>
  </div>;
}
