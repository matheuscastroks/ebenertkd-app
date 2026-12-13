import Link from "next/link";
import { FileText, ImageIcon } from "@/components/ui/icons";
import { DateField } from "@/components/shared/date-field";
import { FileField } from "@/components/shared/file-field";
import { MaskedInput } from "@/components/shared/masked-input";
import { PhoneField } from "@/components/shared/phone-field";
import { AddressFields } from "@/components/shared/address-fields";
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import { Field as FormField, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useDueDayOptions } from "@/components/academy-config-provider";
import { GraduationFields } from "./graduation-fields";
import { StudentAvatar } from "./student-avatar";
import { Field, Section } from "./enrollment-form-fields";
import type { TrainingClass } from "@/features/classes/types";
import type { EnrollmentBundle } from "@/features/students/types";

export type EnrollmentStepProps = {
  bundle: EnrollmentBundle;
  classes: TrainingClass[];
  onValueChange?: (name: string, value: string) => void;
};

const dateValue = (value?: string | null) => value?.slice(0, 10) ?? "";
const labels = {
  profile_photo: "Foto do aluno",
  medical_certificate: "Atestado médico",
} as const;
const documentStatusLabels: Record<string, string> = {
  pending: "Aguardando análise",
  approved: "Aprovado",
  rejected: "Precisa de correção",
};

export function IdentificationEnrollmentStep({ bundle, onValueChange }: EnrollmentStepProps) {
  const { student } = bundle;
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });

  return (
    <Section title="Dados do aluno">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-12 lg:col-span-6">
          <Field
            label="Nome completo"
            name="full_name"
            defaultValue={student.full_name}
            required
            autoComplete="name"
          />
        </div>
        <div className="sm:col-span-6 lg:col-span-3">
          <FormField>
            <FieldLabel htmlFor="enrollment-cpf">CPF *</FieldLabel>
            <MaskedInput
              mask="cpf"
              id="enrollment-cpf"
              name="cpf"
              defaultValue={student.cpf ?? ""}
              required
            />
          </FormField>
        </div>
        <div className="sm:col-span-6 lg:col-span-3">
          <DateField
            id="enrollment-birth-date"
            name="birth_date"
            onValueChange={(value) => onValueChange?.("birth_date", value)}
            label="Data de nascimento"
            defaultValue={dateValue(student.birth_date)}
            min="1920-01-01"
            max={today}
            required
          />
        </div>
        <div className="sm:col-span-4 lg:col-span-3">
          <FormField>
            <FieldLabel htmlFor="enrollment-sex">Sexo *</FieldLabel>
              <Select
                name="sex"
                defaultValue={student.sex ?? ""}
                onValueChange={(value) => onValueChange?.("sex", value)}
                required
              >
              <SelectTrigger id="enrollment-sex" className="w-full">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="feminino">Feminino</SelectItem>
                <SelectItem value="masculino">Masculino</SelectItem>
              </SelectContent>
            </Select>
            <FieldDescription>Usado para as categorias de campeonatos.</FieldDescription>
          </FormField>
        </div>
      </div>
    </Section>
  );
}

export function ContactEnrollmentStep({ bundle }: EnrollmentStepProps) {
  const { student } = bundle;

  return (
    <Section title="Telefones">
      <div className="grid gap-3 sm:grid-cols-2">
        <PhoneField
          id="enrollment-whatsapp"
          label="WhatsApp"
          name="whatsapp"
          defaultValue={student.whatsapp ?? ""}
          required
        />
        <PhoneField
          id="enrollment-guardian-contact"
          label="Contato do responsável"
          name="guardian_contact"
          defaultValue={student.guardian_contact ?? ""}
        />
      </div>
    </Section>
  );
}

export function AddressEnrollmentStep({ bundle }: EnrollmentStepProps) {
  return (
    <Section title="Endereço residencial">
      <AddressFields defaultValue={bundle.student.address} required compact />
    </Section>
  );
}

export function HealthEnrollmentStep({ bundle, onValueChange }: EnrollmentStepProps) {
  const { student } = bundle;

  return (
    <div className="divide-y divide-border">
      <Section title="Condição de saúde" description="Acesso restrito ao professor e responsáveis.">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <FormField>
            <FieldLabel htmlFor="health-condition">Possui condição de saúde? *</FieldLabel>
            <Select
              name="health_condition"
              defaultValue={student.health_condition ?? ""}
              onValueChange={(value) => onValueChange?.("health_condition", value)}
              required
            >
              <SelectTrigger id="health-condition" className="w-full">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="no">Não</SelectItem>
                <SelectItem value="yes">Sim</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          <FormField>
            <FieldLabel htmlFor="health-details">Detalhes da condição</FieldLabel>
            <Textarea
              id="health-details"
              name="health_details"
              defaultValue={student.health_details ?? ""}
              placeholder="O que o professor precisa saber"
              rows={2}
              className="min-h-10"
            />
          </FormField>
        </div>
      </Section>

      <Section title="Cuidados no treino">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field
            label="Medicamentos de uso contínuo"
            name="medications"
            defaultValue={student.medications ?? ""}
          />
          <Field
            label="Alergias"
            name="allergies"
            defaultValue={student.allergies ?? ""}
          />
          <Field
            label="Lesões ou restrições físicas"
            name="injuries"
            defaultValue={student.injuries ?? ""}
          />
        </div>
      </Section>

      <Section title="Contato de emergência">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-12 lg:col-span-5">
            <Field
              label="Nome do contato"
              name="emergency_contact_name"
              defaultValue={student.emergency_contact_name ?? ""}
              required
            />
          </div>
          <div className="sm:col-span-6 lg:col-span-3">
            <Field
              label="Parentesco ou vínculo"
              name="emergency_contact_relationship"
              defaultValue={student.emergency_contact_relationship ?? ""}
              required
            />
          </div>
          <div className="sm:col-span-6 lg:col-span-4">
            <PhoneField
              id="enrollment-emergency-phone"
              label="Telefone de emergência"
              name="emergency_contact_phone"
              defaultValue={student.emergency_contact_phone ?? ""}
              required
            />
          </div>
        </div>
      </Section>
    </div>
  );
}

export function TrainingEnrollmentStep({ bundle, classes, onValueChange }: EnrollmentStepProps) {
  const dueDayOptions = useDueDayOptions();
  const currentDueDay = bundle.enrollment.requested_due_day;
  const dueDayChoices = currentDueDay && !dueDayOptions.includes(currentDueDay) ? [...dueDayOptions, currentDueDay].sort((a, b) => a - b) : dueDayOptions;
  const { student, enrollment } = bundle;
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });
  const selectableClasses = classes.filter(
    (item) => item.status === "active" || item.$id === student.training_class_id
  );

  return (
    <div className="divide-y divide-border">
      <Section
        title="Taekwondo e preferência de pagamento"
        description="Histórico marcial, turma semanal e vencimento desejado."
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-6 lg:col-span-3">
              <DateField
                id="enrollment-tkd-start"
                name="started_at_tkd"
                onValueChange={(value) => onValueChange?.("started_at_tkd", value)}
                label="Início no Taekwondo"
                defaultValue={dateValue(student.started_at_tkd)}
                min="1950-01-01"
                max={today}
                required
              />
            </div>
            <div className="sm:col-span-6 lg:col-span-5">
              <FormField>
                <FieldLabel htmlFor="training-class">Turma desejada *</FieldLabel>
                <Select
                  name="training_class_id"
                  defaultValue={student.training_class_id ?? ""}
                  required
                >
                  <SelectTrigger id="training-class" className="w-full">
                    <SelectValue placeholder="Selecione uma turma" />
                  </SelectTrigger>
                  <SelectContent>
                    {selectableClasses.map((item) => (
                      <SelectItem key={item.$id} value={item.$id}>
                        {item.name} · {item.weekdays.map((day) => day.slice(0, 3)).join("/")} ·{" "}
                        {item.start_time}–{item.end_time}
                        {item.status === "inactive" ? " (inativa)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectableClasses.length === 0 ? (
                  <FieldDescription className="text-destructive">
                    O professor ainda não cadastrou turmas disponíveis.
                  </FieldDescription>
                ) : null}
              </FormField>
            </div>
            <div className="sm:col-span-6 lg:col-span-4">
              <FormField>
                <FieldLabel htmlFor="requested-due-day">Dia de vencimento preferido *</FieldLabel>
                <Select
                  name="requested_due_day"
                  defaultValue={
                    enrollment.requested_due_day ? String(enrollment.requested_due_day) : ""
                  }
                  required
                >
                  <SelectTrigger id="requested-due-day" className="w-full">
                    <SelectValue placeholder="Selecione o dia" />
                  </SelectTrigger>
                  <SelectContent>
                    {dueDayChoices.map((day) => (
                      <SelectItem key={day} value={String(day)}>
                        Dia {day} de cada mês
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            </div>
            <div className="sm:col-span-6 lg:col-span-5">
              <GraduationFields defaultRankKey={student.rank_key} />
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}

export function DocumentsEnrollmentStep({ bundle }: EnrollmentStepProps) {
  const { student, documents } = bundle;
  const profilePhoto = documents.find(
    (document) => document.document_type === "profile_photo" && document.status !== "rejected"
  );

  return (
    <div className="divide-y divide-border">
      <Section
        title="Documentos"
        description="Arquivos seguros de até 5 MB. Se recarregar a página, selecione novamente arquivos ainda não enviados."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex items-start gap-3.5">
            <StudentAvatar
              name={student.full_name} sex={student.sex}
              photoDocumentId={profilePhoto?.$id}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <FileField
                name="profile_photo"
                crop
                label="Foto do aluno *"
                accept="image/jpeg,image/png,image/webp"
                description={
                  profilePhoto
                    ? "Envie outro arquivo somente se desejar substituir a foto atual."
                    : "Obrigatória. JPG, PNG ou WebP, até 5 MB."
                }
              />
            </div>
          </div>

          <div>
            <FileField
              name="medical_certificate"
              label="Atestado médico"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              description="Recomendado para prática esportiva. Imagem ou PDF, até 5 MB."
            />
          </div>

          {documents.length > 0 ? (
            <div className="flex flex-wrap gap-3 border-t border-border pt-3 md:col-span-2">
              {documents.map((document) => (
                <Attachment key={document.$id}>
                  <AttachmentMedia>
                    {document.document_type === "profile_photo" ? (
                      <ImageIcon aria-hidden="true" />
                    ) : (
                      <FileText aria-hidden="true" />
                    )}
                  </AttachmentMedia>
                  <AttachmentContent>
                    <AttachmentTitle>
                      <Link
                        className="inline-flex min-h-11 items-center underline"
                        href={`/api/student-documents/${document.$id}`}
                      >
                        {labels[document.document_type]}
                      </Link>
                    </AttachmentTitle>
                    <AttachmentDescription>
                      {document.status === "rejected"
                        ? document.rejection_reason
                          ? `Correção: ${document.rejection_reason}`
                          : "Precisa de correção"
                        : documentStatusLabels[document.status] ?? document.status}
                    </AttachmentDescription>
                  </AttachmentContent>
                </Attachment>
              ))}
            </div>
          ) : null}
        </div>
      </Section>
    </div>
  );
}
