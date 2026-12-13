"use client";

import * as React from "react";
import { Editable as EditablePrimitive } from "@ark-ui/react/editable";
export { useEditable } from "@ark-ui/react/editable";
import { cn } from "@/lib/utils";

function Editable({ className, ...props }: React.ComponentProps<typeof EditablePrimitive.Root>) {
  return <EditablePrimitive.Root data-slot="editable" className={cn("flex min-w-0 items-start gap-2", className)} {...props} />;
}

function EditableArea({ className, ...props }: React.ComponentProps<typeof EditablePrimitive.Area>) {
  return <EditablePrimitive.Area data-slot="editable-area" className={cn("grid min-w-0 flex-1", className)} {...props} />;
}

function EditablePreview({ className, ...props }: React.ComponentProps<typeof EditablePrimitive.Preview>) {
  return <EditablePrimitive.Preview data-slot="editable-preview" className={cn("min-h-11 min-w-0 rounded-md border border-transparent px-3 py-2.5 text-sm break-words hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[placeholder-shown]:text-muted-foreground", className)} {...props} />;
}

function EditableControl({ className, ...props }: React.ComponentProps<typeof EditablePrimitive.Control>) {
  return <EditablePrimitive.Control data-slot="editable-control" className={cn("flex shrink-0 items-center gap-1", className)} {...props} />;
}

const EditableInput = EditablePrimitive.Input;
const EditableEditTrigger = EditablePrimitive.EditTrigger;
const EditableSubmitTrigger = EditablePrimitive.SubmitTrigger;
const EditableCancelTrigger = EditablePrimitive.CancelTrigger;
const EditableContext = EditablePrimitive.Context;

export {
  Editable, EditableArea, EditablePreview, EditableInput, EditableControl,
  EditableEditTrigger, EditableSubmitTrigger, EditableCancelTrigger, EditableContext,
};
