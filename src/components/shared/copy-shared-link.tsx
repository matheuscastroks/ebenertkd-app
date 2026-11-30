"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CopySharedLink({ path, label }: { path: string; label: string }) {
  const [manualLink, setManualLink] = useState<string | null>(null);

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
      <Button type="button" variant="outline" onClick={copy}>{label}</Button>
      {manualLink ? (
        <label className="grid gap-1 text-sm">
          Copie o endereço
          <Input value={manualLink} readOnly onFocus={(event) => event.currentTarget.select()} />
        </label>
      ) : null}
    </div>
  );
}
