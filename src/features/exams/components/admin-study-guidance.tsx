import { publishExamStudyAction } from "@/app/actions/exam-study";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { ExamEvent } from "@/features/exams/types";
import { StudyRevision } from "./study-guidance";

export function AdminExamStudyGuidance({ event }: { event: ExamEvent }) {
  const closed = event.status === "completed" || event.status === "cancelled";
  if (closed && !event.study) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Orientações da banca</CardTitle>
        <CardDescription>{event.study ? <StudyRevision study={event.study} /> : "Conteúdo para os alunos inscritos e responsáveis."}</CardDescription>
      </CardHeader>
      <CardContent>
        {closed ? <p className="whitespace-pre-wrap break-words text-sm">{event.study?.guidance}</p> : (
          <form action={publishExamStudyAction} className="space-y-4">
            <input type="hidden" name="event_id" value={event.$id} />
            <input type="hidden" name="revision" value={event.study?.revision ?? 0} />
            <Field>
              <FieldLabel htmlFor="exam-study-guidance">Conteúdo da preparação</FieldLabel>
              <Textarea id="exam-study-guidance" name="guidance" rows={5} maxLength={4000} required defaultValue={event.study?.guidance ?? ""} aria-describedby="exam-study-help" />
              <FieldDescription id="exam-study-help">Indique o que revisar para este exame. O material do catálogo por faixa aparece junto às orientações.</FieldDescription>
            </Field>
            <FormSubmitButton pendingLabel="Publicando…">{event.study ? "Publicar revisão" : "Publicar orientações"}</FormSubmitButton>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
