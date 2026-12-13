"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { poomsaeEmbedUrl, poomsaeVideoUrl } from "../study-resources";

export function PoomsaePlayer({ form }: { form: string }) {
  const [loaded, setLoaded] = useState(false);
  const embed = poomsaeEmbedUrl(form);
  const external = poomsaeVideoUrl(form);
  if (!embed || !external) return <p className="text-sm text-muted-foreground">Ainda não há uma demonstração em vídeo para esta forma.</p>;
  return (
    <section className="space-y-3">
      <div className="aspect-video overflow-hidden rounded-lg bg-muted">
        {loaded ? (
          <iframe
            className="size-full border-0"
            src={embed}
            title={`Demonstração de ${form} — Kukkiwon`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-3 p-5 text-center">
            <span className="text-sm text-muted-foreground">Demonstração da Kukkiwon</span>
            <Button type="button" onClick={() => setLoaded(true)} className="min-h-11">
              <Play className="size-4" aria-hidden="true" />
              Assistir {form}
            </Button>
            <span className="text-xs text-muted-foreground">O vídeo será carregado do YouTube.</span>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Se o vídeo não carregar,{" "}
        <a className="underline underline-offset-4" href={external} target="_blank" rel="noreferrer">abrir no YouTube</a>.
      </p>
    </section>
  );
}
