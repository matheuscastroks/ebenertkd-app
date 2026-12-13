"use client";

import { useEffect, useRef, useState } from "react";
import { signContractAction } from "@/app/actions/contract-signature";
import { SignaturePad as DrawingPad } from "@/components/ui/signature-pad";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckCircle2, FileSignature, Info } from "@/components/ui/icons";
import { FormSubmitButton } from "@/components/shared/form-submit-button";

export function SignaturePad({ contractId, content }: { contractId: string; content: string }) {
  const revision = useRef(0);
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const readingRef = useRef<HTMLDivElement>(null);
  const [read, setRead] = useState(false);
  const [typedName, setTypedName] = useState("");

  useEffect(() => {
    const reading = readingRef.current;
    if (reading && reading.scrollHeight <= reading.clientHeight + 4) setRead(true);
  }, []);

  return (
    <form
      action={signContractAction}
      onSubmit={(event) => {
        const input = signatureInputRef.current;
        if (!input) return event.preventDefault();
        input.value = image;
        if (typedName.trim().length >= 3) {
          const canvas = document.createElement("canvas");
          canvas.width = 960;
          canvas.height = 320;
          const context = canvas.getContext("2d");
          if (!context) {
            event.preventDefault();
            setFailed(true);
            return;
          }
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.fillStyle = "#0f172a";
          context.font = "64px sans-serif";
          context.fillText(typedName.trim(), 32, 160, 896);
          input.value = canvas.toDataURL("image/png");
        }
        if (!input.value) event.preventDefault();
      }}
      className="space-y-5"
    >
      <input type="hidden" name="contract_id" value={contractId} />
      <input type="hidden" name="read_confirmed" value={read ? "true" : "false"} />
      <input ref={signatureInputRef} type="hidden" name="signature_data_url" />

      {/* Box de Leitura com Barra de Progresso/Status */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-muted-foreground">
            Texto integral do contrato
          </span>
          {read ? (
            <span className="flex items-center gap-1 font-medium text-success-foreground dark:text-success-foreground">
              <CheckCircle2 className="size-3.5" /> Leitura confirmada
            </span>
          ) : (
            <span className="flex items-center gap-1 font-medium text-warning-foreground dark:text-warning-foreground">
              <Info className="size-3.5" /> Role até o fim para liberar a assinatura
            </span>
          )}
        </div>

        <ScrollArea className="h-80 rounded-xl border bg-muted/20" viewportProps={{
          ref: readingRef,
          tabIndex: 0,
          role: "region",
          "aria-label": "Texto integral do contrato",
          onScroll: ({ currentTarget: node }) => {
            if (node.scrollTop + node.clientHeight >= node.scrollHeight - 8) setRead(true);
          },
        }}>
          <div className="whitespace-pre-wrap p-5 text-sm leading-relaxed wrap-anywhere">
            {content}
            <p className="mt-8 border-t pt-4 text-center text-xs text-muted-foreground">Fim do contrato</p>
          </div>
        </ScrollArea>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold">Assinatura manuscrita digital</p>
        <p className="text-sm text-muted-foreground">Assine com o dedo, a caneta ou o mouse.</p>
        <DrawingPad
          translations={{ control: "Área para desenhar sua assinatura", clearTrigger: "Limpar assinatura" }}
          onDraw={() => {
            revision.current++;
            setImage("");
            setFailed(false);
          }}
          onDrawEnd={async ({ getDataUrl, paths }) => {
            const id = ++revision.current;
            if (!paths.length) return setImage("");
            try {
              const png = await getDataUrl("image/png");
              if (revision.current === id) setImage(png);
            } catch {
              if (revision.current === id) setFailed(true);
            }
          }}
        />
        {failed && <p role="alert">Não foi possível gerar a assinatura. Tente novamente.</p>}
      </div>

      <label className="grid grid-cols-1 gap-2 text-sm font-medium" htmlFor={`typed-signature-${contractId}`}>Ou assine digitando seu nome completo
        <input id={`typed-signature-${contractId}`} aria-label="Ou assine digitando seu nome completo" value={typedName} onChange={(event) => setTypedName(event.target.value)} autoComplete="name" maxLength={150} className="h-11 rounded-lg border border-input bg-background px-3" aria-describedby={`typed-signature-help-${contractId}`} />
        <span id={`typed-signature-help-${contractId}`} className="text-sm font-normal text-muted-foreground">O nome digitado substitui o desenho e será incluído no documento assinado.</span>
      </label>

      {/* Termo de Concordância */}
      <label className="flex items-start gap-3 rounded-xl bg-muted p-4 text-xs sm:text-sm cursor-pointer select-none">
        <input
          name="accepted"
          type="checkbox"
          required
          className="mt-0.5 size-4 rounded border-border accent-primary cursor-pointer"
        />
        <span className="text-foreground leading-normal">
          Declaro que li atentamente o contrato, concordo com seus termos, normas da academia e reconheço a validade jurídica desta assinatura eletrônica.
        </span>
      </label>

      {/* Botão de Envio */}
      <FormSubmitButton
        type="submit"
        disabled={!read || (!image && typedName.trim().length < 3)}
        className="h-11 w-full sm:w-auto font-medium"
        pendingLabel="Gravando assinatura e emitindo PDF…"
      >
        <FileSignature className="mr-2 size-4" />
        Assinar contrato agora
      </FormSubmitButton>
    </form>
  );
}
