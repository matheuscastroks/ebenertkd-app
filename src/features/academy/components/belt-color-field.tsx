"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { BELT_COLOR_PALETTE, parseHexInput, swatchOutline } from "@/features/academy/belt-colors";
import {
  ColorPicker,
  ColorPickerSwatch,
  ColorPickerSwatchGroup,
  ColorPickerSwatchIndicator,
  ColorPickerSwatchTrigger
} from "@/components/ui/color-picker";

/**
 * Escolha de cor da faixa: paleta de cores comuns para pré-seleção, seletor livre (color picker) e campo de hex.
 * Os três editam o mesmo valor `#rrggbb`.
 */
export function BeltColorField({
  id,
  label,
  value,
  onChange,
  error
}: {
  id: string;
  label: string;
  value: string;
  onChange: (hex: string) => void;
  error?: string;
}) {
  const [text, setText] = useState(value);
  const [rejected, setRejected] = useState(false);
  const selectedIndex = BELT_COLOR_PALETTE.findIndex((item) => item.hex === value.toLowerCase());
  // Quando a cor muda por fora (paleta, seletor), o campo de hex acompanha.
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setText(value);
  }

  return (
    <div className="space-y-2" role="group" aria-labelledby={`${id}-label`}>
      <span id={`${id}-label`} className="text-sm font-medium text-foreground">
        {label}
      </span>
      <ColorPicker
        className="w-full"
        value={parseHexInput(value) ?? "#000000"}
        onValueChange={({ value: next }) => onChange(next.toString("hex").toLowerCase())}
      >
        <ColorPickerSwatchGroup role="radiogroup" aria-label={`${label}: cores comuns`}>
          {BELT_COLOR_PALETTE.map((color, index) => (
            <ColorPickerSwatchTrigger
              key={color.id}
              type="button"
              value={color.hex}
              role="radio"
              aria-pressed={undefined}
              aria-checked={value.toLowerCase() === color.hex}
              tabIndex={index === Math.max(0, selectedIndex) ? 0 : -1}
              aria-label={color.label}
              title={color.label}
              onKeyDown={(event) => {
                const step = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1
                  : ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 0;
                if (!step) return;
                event.preventDefault();
                const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
                if (!buttons?.length) return;
                const next = buttons[(index + step + buttons.length) % buttons.length];
                next.focus();
                next.click();
              }}
              className="size-11 rounded-full"
            >
              <ColorPickerSwatch value={color.hex} style={{ borderColor: swatchOutline(color.hex) }}>
                <ColorPickerSwatchIndicator className="m-auto size-6 rounded-full bg-black/65 [&[hidden]]:hidden [&_svg]:size-4" />
              </ColorPickerSwatch>
            </ColorPickerSwatchTrigger>
          ))}
        </ColorPickerSwatchGroup>
      </ColorPicker>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          aria-label={`${label}: seletor de cor livre`}
          value={parseHexInput(value) ?? "#000000"}
          onChange={(event) => onChange(event.target.value.toLowerCase())}
          className="h-11 w-12 shrink-0 cursor-pointer rounded-md border border-border bg-background p-1"
        />
        <Input
          aria-label={`${label}: código hexadecimal`}
          aria-invalid={rejected || Boolean(error) ? true : undefined}
          value={text}
          maxLength={7}
          spellCheck={false}
          autoCapitalize="off"
          onChange={(event) => {
            setText(event.target.value);
            setRejected(false);
            // Enquanto digita só vale o hex completo (#rrggbb): o atalho de 3 dígitos ("#abc") é aceito ao sair do campo.
            if (/^#?[0-9a-f]{6}$/i.test(event.target.value.trim())) onChange(parseHexInput(event.target.value) as string);
          }}
          onBlur={() => {
            const parsed = parseHexInput(text);
            if (parsed) onChange(parsed);
            else if (text.trim() !== "") setRejected(true);
            setText(parsed ?? value);
          }}
          className="h-11 w-28 font-mono tabular-nums"
        />
      </div>
      {rejected ? <p className="text-sm text-destructive">Use o formato #RRGGBB.</p> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
