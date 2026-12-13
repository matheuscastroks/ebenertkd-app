import { NumberInput, NumberInputGroup, NumberInputInput, NumberInputDecrement, NumberInputIncrement } from "@/components/ui/number-input";
import Link from "next/link";
import { CalendarCheck2Icon } from "@/components/ui/calendar-check-2";
import { PlusIcon } from "@/components/ui/plus";
import { SquarePenIcon } from "@/components/ui/square-pen";
import { createTrainingClassAction, updateTrainingClassAction } from "@/app/actions/training-classes";
import { EmptyState } from "@/components/shared/empty-state";
import { OperationToast } from "@/components/shared/operation-toast";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { ResponsiveDialog } from "@/components/shared/responsive-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ClassStatusToggle } from "@/features/classes/components/class-status-toggle";
import { WEEKDAYS, type TrainingClass } from "@/features/classes/types";
import { LocationSelect } from "@/features/locations/components/location-select";
import type { TrainingLocation } from "@/features/locations/types";
import { adminClassPath } from "@/lib/navigation/routes";

export const TRAINING_CLASS_COLUMNS = ["Turma", "Dias", "Horário", "Local", "Capacidade", "Situação", "Ações"] as const;

const weekdayLabels: Record<string, string> = {
  Segunda: "Seg",
  Terça: "Ter",
  Quarta: "Qua",
  Quinta: "Qui",
  Sexta: "Sex",
  Sábado: "Sáb",
  Domingo: "Dom"
};

function WeekdayFields({ selected = [], idSuffix }: { selected?: string[]; idSuffix: string }) {
  return (
    <FieldSet>
      <FieldLegend variant="label">Dias de treino da semana</FieldLegend>
      <FieldGroup className="flex-row flex-wrap gap-2 pt-1">
        {WEEKDAYS.map((day) => (
          <label
            key={day}
            htmlFor={`weekday-${day}-${idSuffix}`}
            className="flex min-h-11 cursor-pointer touch-manipulation items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium transition-colors duration-(--duration-quick) ease-(--ease-smooth-out) hover:bg-muted motion-reduce:transition-none"
          >
            <Checkbox
              id={`weekday-${day}-${idSuffix}`}
              name="weekdays"
              value={day}
              defaultChecked={selected.includes(day)}
            />
            <span>{weekdayLabels[day] ?? day}</span>
          </label>
        ))}
      </FieldGroup>
    </FieldSet>
  );
}

function Fields({
  trainingClass,
  locations = [],
}: {
  trainingClass?: TrainingClass;
  locations?: TrainingLocation[];
}) {
  const suffix = trainingClass?.$id ?? "new";
  return (
    <div className="space-y-4 pt-2">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={`class-name-${suffix}`}>Nome da turma</FieldLabel>
          <Input
            id={`class-name-${suffix}`}
            name="name"
            defaultValue={trainingClass?.name}
            placeholder="Ex.: Infantil — Noite (Tigres)"
            className="h-11 text-sm"
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`class-location-${suffix}`}>Dojang / Local de treino</FieldLabel>
          <LocationSelect
            id={`class-location-${suffix}`}
            name="location"
            defaultValue={trainingClass?.location ?? ""}
            locations={locations}
            placeholder="Selecione o dojang ou local"
          />
        </Field>
      </div>

      <WeekdayFields selected={trainingClass?.weekdays} idSuffix={suffix} />

      <div className="flex flex-wrap items-end gap-3">
        <Field className="w-36">
          <FieldLabel htmlFor={`class-start-${suffix}`}>Início</FieldLabel>
          <Input
            id={`class-start-${suffix}`}
            name="start_time"
            type="time"
            defaultValue={trainingClass?.start_time}
            className="h-11 text-sm"
            required
          />
        </Field>
        <Field className="w-36">
          <FieldLabel htmlFor={`class-end-${suffix}`}>Término</FieldLabel>
          <Input
            id={`class-end-${suffix}`}
            name="end_time"
            type="time"
            defaultValue={trainingClass?.end_time}
            className="h-11 text-sm"
            required
          />
        </Field>
        <Field className="w-full sm:w-52">
          <FieldLabel htmlFor={`class-capacity-${suffix}`}>Capacidade</FieldLabel>
          <NumberInput min={1} max={500} step={1} defaultValue={trainingClass?.capacity ?? ""}>
            <NumberInputGroup className="min-h-11">
              <NumberInputDecrement aria-label="Diminuir capacidade" />
              <NumberInputInput id={`class-capacity-${suffix}`} name="capacity" placeholder="Ilimitado" />
              <NumberInputIncrement aria-label="Aumentar capacidade" />
            </NumberInputGroup>
          </NumberInput>
        </Field>
      </div>
    </div>
  );
}

export function ClassManager({
  classes,
  locations = [],
  notice,
  noticeTone = "success",
}: {
  classes: TrainingClass[];
  locations?: TrainingLocation[];
  notice?: string;
  noticeTone?: "error" | "success";
}) {
  return (
    <div className="space-y-6">
      {notice ? (
        <OperationToast
          tone={noticeTone}
          title={notice}
          clearParams={["created", "updated", "error"]}
        />
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {classes.length === 0 ? "" : `${classes.filter((item) => item.status === "active").length} de ${classes.length} turma${classes.length === 1 ? "" : "s"} ativa${classes.length === 1 ? "" : "s"}`}
        </p>

        <ResponsiveDialog
          size="xl"
          trigger={
            <Button className="min-h-11 shrink-0 font-medium touch-manipulation">
              <PlusIcon className="size-4 mr-1.5" aria-hidden="true" />
              Nova turma
            </Button>
          }
          title="Cadastrar nova turma"
          description="Adicione uma turma com horários e dias fixos para os treinos da academia."
        >
          <form action={createTrainingClassAction} className="space-y-5">
            <Fields locations={locations} />
            <FormSubmitButton className="min-h-11 w-full sm:w-auto" pendingLabel="Criando turma…">
              Salvar nova turma
            </FormSubmitButton>
          </form>
        </ResponsiveDialog>
      </div>

      <section>
        {classes.length === 0 ? (
          <EmptyState
            illustration="empty-classes"
            title="Nenhuma turma cadastrada"
            description="Use Nova turma para cadastrar o primeiro horário. Os alunos escolhem a turma no cadastro."
          />
        ) : (
          <div className="min-w-0 overflow-hidden rounded-xl bg-card shadow-xs [&>[data-slot=table-container]]:scroll-ps-28 sm:[&>[data-slot=table-container]]:scroll-ps-40">
            <Table aria-label="Grade de turmas">
              <TableHeader className="bg-muted/40">
                <TableRow>
                  {TRAINING_CLASS_COLUMNS.map((column) => (
                    <TableHead key={column} scope="col" className="first:sticky first:left-0 first:z-10 first:bg-muted first:pl-3 sm:first:pl-5">
                      {column}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {classes.map((trainingClass) => {
                  const active = trainingClass.status === "active";
                  return (
                    <TableRow key={trainingClass.$id}>
                      <TableCell className="sticky left-0 z-10 w-28 min-w-28 max-w-28 whitespace-normal bg-card first:pl-3 sm:w-40 sm:min-w-40 sm:max-w-40 sm:first:pl-5">
                        <Link href={adminClassPath(trainingClass.$id)} className="flex min-h-11 items-center rounded-sm font-semibold [overflow-wrap:anywhere] underline-offset-4 hover:underline focus-visible:underline">
                          {trainingClass.name}
                        </Link>
                      </TableCell>
                      <TableCell className="min-w-28 max-w-40 whitespace-normal">{trainingClass.weekdays.map((day) => weekdayLabels[day] ?? day).join(", ") || "—"}</TableCell>
                      <TableCell className="font-medium tabular-nums">{trainingClass.start_time} às {trainingClass.end_time}</TableCell>
                      <TableCell className="min-w-28 max-w-48 whitespace-normal [overflow-wrap:anywhere]">{trainingClass.location || "—"}</TableCell>
                      <TableCell className="tabular-nums">{trainingClass.capacity ?? "Ilimitada"}</TableCell>
                      <TableCell>
                        <StatusBadge tone={active ? "success" : "neutral"}>{active ? "Ativa" : "Pausada"}</StatusBadge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                            <ClassStatusToggle classId={trainingClass.$id} active={active} />

                            <Button asChild size="sm" variant="outline" className="min-h-11 touch-manipulation">
                              <Link href={adminClassPath(trainingClass.$id)}>
                                <CalendarCheck2Icon className="size-4 mr-1.5" aria-hidden="true" />
                                Fazer chamada
                              </Link>
                            </Button>

                            <ResponsiveDialog
                              size="xl"
                              trigger={
                                <Button variant="ghost" size="sm" className="min-h-11 touch-manipulation">
                                  <SquarePenIcon className="size-3.5 mr-1.5" aria-hidden="true" />
                                  Editar
                                </Button>
                              }
                              title={`Editar ${trainingClass.name}`}
                              description="Atualize nome, dias, horário, local e capacidade da turma."
                            >
                              <form action={updateTrainingClassAction} className="space-y-5">
                                <input type="hidden" name="class_id" value={trainingClass.$id} />
                                <Fields trainingClass={trainingClass} locations={locations} />
                                <FormSubmitButton className="min-h-11 w-full sm:w-auto" pendingLabel="Salvando…">
                                  Salvar alterações
                                </FormSubmitButton>
                              </form>
                            </ResponsiveDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}
