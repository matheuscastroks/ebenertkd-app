"use client";

import { Clipboard, ClipboardInput } from "@/components/ui/clipboard";
import { QrCode, QrCodeFrame } from "@/components/ui/qr-code";
import { Toggle } from "@/components/ui/toggle";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopySharedLink({ path, label }: { path: string; label: string }) {
  const fieldId = useId();
  const [manualLink, setManualLink] = useState<string | null>(null);

  const [qr, setQr] = useState(false);

  async function copy() {
    const url = new URL(path, window.location.origin).toString();
    try {
      await window.navigator.clipboard.writeText(url);
      setManualLink(null);
      toast.success("Link copiado");
    } catch {
      setManualLink(url);
    }
  }

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" onClick={copy}>{label}</Button>
        <Toggle type="button" pressed={qr} onPressedChange={setQr} className="min-h-11" aria-expanded={qr}>
          QR Code
        </Toggle>
      </div>
      {qr && (
        <QrCode value={new URL(path, window.location.origin).toString()} className="rounded-xl bg-white p-4">
          <QrCodeFrame aria-label="QR Code do link compartilhado" className="size-44" />
        </QrCode>
      )}
      {manualLink && (
        <Clipboard value={manualLink} className="grid gap-1 text-sm">
          <label htmlFor={fieldId}>Copie o endereço</label>
          <ClipboardInput id={fieldId} className="h-11" readOnly onFocus={(event) => event.currentTarget.select()} />
        </Clipboard>
      )}
    </div>
  );
}
