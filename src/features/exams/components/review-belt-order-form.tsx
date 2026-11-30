"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { reviewExamBeltOrderAction } from "@/app/actions/exam-belt-orders";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ExamParticipant } from "@/features/exams/types";

type OrderSnapshot = Pick<ExamParticipant, "$id" | "event_id" | "belt_order_submitted_at" | "belt_order_confirmed_at" | "belt_order_supplier_reference">;

export function ReviewBeltOrderForm({ participant, profileId }: { participant: OrderSnapshot; profileId?: string }) {
  const [state, action] = useActionState(reviewExamBeltOrderAction, {});
  const router = useRouter();
  useEffect(() => { if (state.saved) router.refresh(); }, [state, router]);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="event_id" value={participant.event_id} />
      <input type="hidden" name="participant_id" value={participant.$id} />
      <input type="hidden" name="student_profile_id" value={profileId ?? ""} />
      <input type="hidden" name="submitted_at" value={participant.belt_order_submitted_at ?? ""} />
      <Field className="w-full sm:w-auto">
        <FieldLabel htmlFor={participant.$id + "-ref"}>Referência do fornecedor (opcional)</FieldLabel>
        <Input id={participant.$id + "-ref"} name="supplier_reference" maxLength={100} className="min-h-11" defaultValue={participant.belt_order_supplier_reference ?? ""} />
      </Field>
      <FormSubmitButton name="operation" value="confirm" pendingLabel="Salvando…">
        {participant.belt_order_confirmed_at ? "Atualizar referência" : "Conferir pedido"}
      </FormSubmitButton>
      {participant.belt_order_confirmed_at ? <FormSubmitButton name="operation" value="reopen" variant="outline" formNoValidate pendingLabel="Reabrindo…">Reabrir pedido</FormSubmitButton> : null}
      {state.error ? <p role="alert" className="w-full text-sm text-destructive">{state.error}</p> : null}
    </form>
  );
}
