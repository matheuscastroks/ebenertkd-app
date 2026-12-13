"use client";

import { useState, type ComponentProps } from "react";
import { Check, Pencil, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Editable, EditableArea, EditablePreview, EditableInput, EditableControl,
  EditableEditTrigger, EditableSubmitTrigger, EditableCancelTrigger
} from "@/components/ui/editable";

type EditableFieldProps = Pick<ComponentProps<typeof Input>, "id" | "name" | "type" | "maxLength" | "required" | "autoComplete"> & {
  label: string;
  defaultValue: string;
  invalid?: boolean;
};

/** Aplica o valor ao formulário somente na confirmação. O formulário mantém seu próprio salvamento. */
export function EditableField({ id, name, label, defaultValue, invalid, required, ...inputProps }: EditableFieldProps) {
  const [value, setValue] = useState(defaultValue);
  return (
    <>
      <input type="hidden" name={name} value={value} />
      <Editable
        defaultValue={defaultValue}
        ids={{ input: id }}
        activationMode="click"
        submitMode="enter"
        placeholder="Não informado"
        invalid={invalid}
        required={required}
        translations={{ edit: `Editar ${label}`, submit: `Aplicar ${label}`, cancel: `Cancelar edição de ${label}`, input: label }}
        onValueCommit={({ value: next }) => setValue(next)}
      >
        <EditableArea>
          <EditableInput asChild>
            <Input {...inputProps} aria-label={label} aria-invalid={invalid || undefined} className="min-h-11" />
          </EditableInput>
          <EditablePreview />
        </EditableArea>
        <EditableControl>
          <EditableEditTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="min-h-11 min-w-11" aria-label={`Editar ${label}`}><Pencil aria-hidden="true" className="size-4" /></Button>
          </EditableEditTrigger>
          <EditableSubmitTrigger asChild>
            <Button type="button" variant="outline" size="icon" className="min-h-11 min-w-11" aria-label={`Aplicar ${label}`}><Check aria-hidden="true" className="size-4" /></Button>
          </EditableSubmitTrigger>
          <EditableCancelTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="min-h-11 min-w-11" aria-label={`Cancelar edição de ${label}`}><X aria-hidden="true" className="size-4" /></Button>
          </EditableCancelTrigger>
        </EditableControl>
      </Editable>
    </>
  );
}
