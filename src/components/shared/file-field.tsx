"use client";

import { useId, useState } from "react";
import { FileUpload, FileUploadDropzone, FileUploadList, FileUploadTrigger } from "@/components/ui/file-upload";
import { Field, FieldLabel } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { ImageUploadInput } from "@/components/shared/image-upload-input";

export function FileField({ name, label, accept, description, required = false, crop = false }: { name: string; label: string; accept: string; description: string; required?: boolean; crop?: boolean }) {
  const id = useId();
  const [error, setError] = useState(false);
  if (crop) return <Field>
    <FieldLabel htmlFor={id}>{label}{required ? " *" : ""}</FieldLabel>
    <ImageUploadInput id={id} name={name} accept={accept} required={required} aspectRatio={1} />
    <p className="text-sm text-muted-foreground">{description}</p>
  </Field>;
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}{required ? " *" : ""}</FieldLabel>
      <FileUpload
        ids={{ hiddenInput: id }}
        name={name}
        required={required}
        accept={accept.split(",").map((type) => type.trim())}
        maxFiles={1}
        translations={{ deleteFile: (file) => "Remover " + file.name }}
        onFileChange={({ rejectedFiles }) => setError(rejectedFiles.length > 0)}
      >
        <FileUploadDropzone aria-label={`Arraste o arquivo para anexar a ${label}`} className="p-4">
          <FileUploadTrigger asChild>
            <Button type="button" variant="outline" aria-label={`Selecionar ${label}`}>Selecionar arquivo</Button>
          </FileUploadTrigger>
          <span className="text-sm text-muted-foreground">{description}</span>
        </FileUploadDropzone>
        <FileUploadList />
        {error && <p role="alert" className="text-sm text-destructive">Selecione um único arquivo no formato indicado.</p>}
      </FileUpload>
    </Field>
  );
}
