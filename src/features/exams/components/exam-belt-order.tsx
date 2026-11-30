"use client";

import { useActionState } from "react";
import { saveExamBeltOrderAction } from "@/app/actions/exam-belt-orders";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function ExamBeltOrder({ eventId, participantId, profileId, model, lengthCm, confirmed, supplierReference, canEdit = true }: {
  eventId: string;
  participantId: string;
  profileId?: string;
  model?: string | null;
  lengthCm?: number | null;
  confirmed: boolean;
  supplierReference?: string | null;
  canEdit?: boolean;
}) {
  const [state, action] = useActionState(saveExamBeltOrderAction, {});
  return (
    <details className="space-y-3 border-t border-border pt-3">
      <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">
        Pedido de faixa{confirmed ? " · Conferido" : model ? " · Enviado" : ""}
      </summary>
      {confirmed || !canEdit ? (
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div><dt className="text-muted-foreground">Modelo</dt><dd>{model || "Aguardando o responsável"}</dd></div>
          <div><dt className="text-muted-foreground">Comprimento</dt><dd>{lengthCm ? lengthCm + " cm" : "A informar"}</dd></div>
          {supplierReference ? <div><dt className="text-muted-foreground">Referência</dt><dd>{supplierReference}</dd></div> : null}
        </dl>
      ) : (
        <form action={action} className="space-y-3">
          <input type="hidden" name="event_id" value={eventId} />
          <input type="hidden" name="participant_id" value={participantId} />
          <input type="hidden" name="profile_id" value={profileId ?? ""} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={participantId + "-model"}>Modelo</FieldLabel>
              <Input id={participantId + "-model"} className="min-h-11" name="model" maxLength={100} defaultValue={model ?? ""} required />
            </Field>
            <Field>
              <FieldLabel htmlFor={participantId + "-length"}>Comprimento em cm</FieldLabel>
              <Input id={participantId + "-length"} className="min-h-11" name="length_cm" type="number" inputMode="numeric" step={1} min={50} max={500} defaultValue={lengthCm ?? ""} required />
            </Field>
          </div>
          <FieldDescription>Informe o modelo e, se tiver uma faixa que serve bem, meça de ponta a ponta.</FieldDescription>
          <FormSubmitButton pendingLabel="Salvando pedido…">Salvar pedido</FormSubmitButton>
          {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
          {state.saved ? <p role="status" className="text-sm text-muted-foreground">Pedido enviado para conferência.</p> : null}
        </form>
      )}
    </details>
  );
}
