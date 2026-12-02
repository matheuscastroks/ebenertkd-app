"use client";

import { useState } from "react";
import Link from "next/link";
import { ReadableDate } from "@/components/shared/readable-date";
import {
  adminUpdateStudentAction,
  advanceToSignatureAction,
  reviewDocumentAction,
  saveFinancialReviewAction,
  setAccessOverrideAction
} from "@/app/actions/enrollment-review";
import { renewContractAction } from "@/app/actions/renewals";
import { AddressFields } from "@/components/shared/address-fields";
import { DateField } from "@/components/shared/date-field";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { MaskedInput } from "@/components/shared/masked-input";
import { OperationToast } from "@/components/shared/operation-toast";
import { PhoneField } from "@/components/shared/phone-field";
import { ResponsiveDialog } from "@/components/shared/responsive-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CheckIcon } from "@/components/ui/check";
import { FilePenLineIcon } from "@/components/ui/file-pen-line";
import { SheetClose } from "@/components/ui/sheet";
import { SquarePenIcon } from "@/components/ui/square-pen";
import { Textarea } from "@/components/ui/textarea";
import { XIcon } from "@/components/ui/x";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle
} from "@/components/ui/attachment";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { StudentAvatar } from "@/features/students/components/student-avatar";
import { GraduationFields } from "@/features/students/components/graduation-fields";
import type { TrainingClass } from "@/features/classes/types";
import { type PublicRank } from "@/features/academy/belt-rules";
import { DEFAULT_BILLING_POLICY, DEFAULT_CONTRACT_POLICY } from "@/features/academy/defaults";
import {
  accessStatusLabel,
  type StudentAppAccessState,
  type StudentAppAccessStatus
} from "@/features/billing/access-lock-rules";
import {
  PARQ_STATUS_LABELS,
  type ParqAssessment,
  type ParqStatus
} from "@/features/students/parq-rules";
import { formatBusinessDateBr } from "@/lib/dates";
import { calculateDefaultContractDates, calculateNextDueDate } from "@/features/students/options";
import { BeltBadge } from "@/features/students/components/belt-badge";
import type { EnrollmentBundle } from "@/features/students/types";
import { centsToReaisInput } from "@/lib/money";
import { formatBrazilianPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import styles from "./review-panel.module.css";
import { ENROLLMENT_STATUS_LABELS } from "@/features/students/enrollment-labels";
import {
  Calendar,
  HeartPulse,
  Phone,
  MapPin,
  User,
  Award,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  ImageIcon,
  Users
} from "@/components/ui/icons";

const dateValue = (value?: string | null) => value?.slice(0, 10) ?? "";

/** Status em que a decisão (liberar assinatura ou renovar) é a ação principal da ficha. */
const DECISION_STATUSES = new Set<string>(["draft", "submitted", "under_review", "awaiting_renewal"]);

/** Rótulos do histórico da análise; ações desconhecidas caem num texto genérico. */
const REVIEW_ACTION_LABELS: Record<string, string> = {
  student_updated: "Dados do aluno atualizados",
  financial_updated: "Condições financeiras salvas",
  awaiting_signature: "Liberada para assinatura",
  document_approved: "Documento aprovado",
  document_rejected: "Documento reprovado"
};

const parqToneMap: Record<ParqStatus, "success" | "warning" | "danger"> = {
  valid: "success",
  expiring_soon: "warning",
  expired: "danger",
  missing: "warning"
};

const accessToneMap: Record<StudentAppAccessStatus, "success" | "warning" | "danger" | "info" | "neutral"> = {
  not_applicable: "neutral",
  active: "success",
  expiring_soon: "warning",
  proof_under_review: "info",
  override: "info",
  locked: "danger"
};

export function ReviewPanel({
  bundle,
  reviews,
  classes = [],
  parqAssessment,
  accessState,
  notice,
  defaultMonthlyFeeCents = DEFAULT_BILLING_POLICY.default_monthly_fee_cents,
  contractDurationMonths = DEFAULT_CONTRACT_POLICY.default_duration_months,
  dueDayOptions = DEFAULT_BILLING_POLICY.due_day_options
}: {
  bundle: EnrollmentBundle;
  reviews: Array<Record<string, unknown>>;
  classes?: TrainingClass[];
  parqAssessment?: ParqAssessment;
  accessState?: StudentAppAccessState;
  notice?: string;
  /** Mensalidade sugerida na aprovação (política da academia). */
  defaultMonthlyFeeCents?: number;
  /** Duração sugerida do contrato, em meses (política da academia). */
  contractDurationMonths?: number;
  /** Configuração da academia lida no servidor pela página e repassada ao painel. */
  dueDayOptions?: number[];
  ranks?: readonly PublicRank[];
  levelLabel?: string;
}) {
  const { student, enrollment, documents } = bundle;
  const [editingBlock, setEditingBlock] = useState<"dados" | "treino" | "saude" | null>(null);
  const [hasHealthCondition, setHasHealthCondition] = useState(
    student.health_condition === "yes" ? "yes" : "no"
  );
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const profilePhoto = documents.find((doc) => doc.document_type === "profile_photo");
  const medicalCertificate = documents.find((doc) => doc.document_type === "medical_certificate");

  const dueDay = enrollment.approved_due_day ?? enrollment.requested_due_day ?? 10;
  const defaultFirstDueDate = enrollment.first_due_date
    ? dateValue(enrollment.first_due_date)
    : calculateNextDueDate(dueDay);
  const contractDates = calculateDefaultContractDates(
    enrollment.contract_start,
    enrollment.contract_end,
    undefined,
    contractDurationMonths
  );

  const isPhotoUploaded = Boolean(profilePhoto);
  const isMedApproved = medicalCertificate?.status === "approved";

  // A decisão da matrícula fica no topo enquanto a ficha espera análise ou renovação;
  // nos demais status ela continua junto do contrato.
  const decisionOnTop = DECISION_STATUSES.has(enrollment.status);
  const decisionPanel = (
    <div className={cn("min-w-0 overflow-hidden rounded-xl bg-card shadow-xs divide-y divide-border", decisionOnTop ? styles.decision : "lg:col-span-5")}>
      {enrollment.status === "awaiting_renewal" ? (
        <section className="p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Renovar contrato</h2>
            <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
              Uma nova versão será emitida mantendo o histórico anterior preservado.
            </p>
          </div>

          <form id="renew-contract-form" action={renewContractAction} className="space-y-3">
            <input type="hidden" name="student_id" value={student.$id} />
            <DateField
              id="renewal-end"
              name="ends_at"
              label="Nova data final"
              min={new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" })}
              required
            />
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" className="min-h-11 w-full">
                  Emitir renovação
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Emitir renovação do contrato?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Uma nova versão do contrato será emitida para assinatura de {student.full_name}, mantendo o histórico anterior preservado.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel type="button">Voltar</AlertDialogCancel>
                  <AlertDialogAction type="submit" form="renew-contract-form">
                    Emitir renovação
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </form>
        </section>
      ) : (
        <section className="p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Decidir matrícula</h2>
            <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
              A assinatura digital é liberada após conferência dos dados cadastrais e financeiros.
            </p>
          </div>

          {/* Checklist de requisitos para liberar assinatura */}
          <div className="divide-y divide-border border-y border-border py-1 text-sm">
            <p className="py-1.5 text-xs font-medium text-muted-foreground">O que falta</p>
            <div className="flex items-center justify-between py-2">
              <span className="text-muted-foreground">Foto cadastrada:</span>
              <span className={isPhotoUploaded ? "font-medium text-success" : "font-medium text-warning-foreground"}>
                {isPhotoUploaded ? "Presente" : "Não enviada"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-muted-foreground">Atestado médico:</span>
              <span className={isMedApproved ? "font-medium text-success" : "font-medium text-muted-foreground"}>
                {isMedApproved ? "Aprovado" : "Pendente ou opcional"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-muted-foreground">Turma vinculada:</span>
              <span className={student.training_class ? "font-medium text-foreground" : "font-medium text-muted-foreground"}>
                {student.training_class ? "Definida" : "Não definida"}
              </span>
            </div>
          </div>

          <form action={advanceToSignatureAction} className="pt-2">
            <input type="hidden" name="student_id" value={student.$id} />
            <FormSubmitButton className="min-h-11 w-full" pendingLabel="Liberando assinatura…">
              <FilePenLineIcon aria-hidden="true" />
              Liberar para assinatura
            </FormSubmitButton>
          </form>
        </section>
      )}
    </div>
  );

  return (
    <div className={cn("space-y-6", styles.panel)}>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex min-w-0 items-center gap-4">
          <StudentAvatar
            name={student.full_name} sex={student.sex}
            photoDocumentId={profilePhoto?.$id}
            size="lg"
          />
          <div>
            <p className="break-words text-lg font-semibold text-foreground">{student.full_name}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-muted-foreground">
              <span>CPF {student.cpf || "não informado"}</span>
              <BeltBadge rankKey={student.rank_key} size="sm" />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge
            tone={
              enrollment.status === "active"
                ? "success"
                : enrollment.status === "cancelled"
                  ? "danger"
                  : enrollment.status === "under_review"
                    ? "warning"
                    : "info"
            }
          >
            {ENROLLMENT_STATUS_LABELS[enrollment.status] ?? enrollment.status}
          </StatusBadge>
        </div>
      </div>

      {notice ? (
        <OperationToast
          tone={notice.includes("Não") || notice.includes("erro") ? "error" : "success"}
          title={notice}
          clearParams={["updated", "error"]}
        />
      ) : null}

      <div className={styles.grid} data-decision-first={decisionOnTop}>
        {decisionOnTop ? decisionPanel : null}
        <section id="dados" aria-label="Dados" className={cn("@container/identity min-w-0 scroll-mt-24", styles.identity)}>
          <div className="overflow-hidden rounded-xl bg-card shadow-xs divide-y divide-border">
            {editingBlock === "dados" ? (
              <form action={adminUpdateStudentAction} className="divide-y divide-border">
                <input type="hidden" name="student_id" value={student.$id} />
                <input type="hidden" name="started_at_tkd" value={dateValue(student.started_at_tkd)} />
                <input type="hidden" name="training_class_id" value={student.training_class_id ?? ""} />
                <input type="hidden" name="rank_key" value={student.rank_key ?? ""} />
                <input type="hidden" name="health_condition" value={student.health_condition ?? ""} />
                <input type="hidden" name="health_details" value={student.health_details ?? ""} />
                <input type="hidden" name="medications" value={student.medications ?? ""} />
                <input type="hidden" name="allergies" value={student.allergies ?? ""} />
                <input type="hidden" name="injuries" value={student.injuries ?? ""} />

                <div className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="flex items-center gap-2 text-lg font-semibold leading-snug text-foreground"><User className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />Identificação e contato</h2>
                      <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
                        Atualize os dados pessoais, canais de comunicação e endereço do aluno.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 items-start gap-4 @min-[27rem]/identity:grid-cols-12">
                    <div className="@min-[27rem]/identity:col-span-12 @min-[40rem]/identity:col-span-5">
                      <Field>
                        <FieldLabel htmlFor="inline-full-name">Nome completo *</FieldLabel>
                        <Input id="inline-full-name" name="full_name" defaultValue={student.full_name} required />
                      </Field>
                    </div>
                    <div className="@min-[27rem]/identity:col-span-6 @min-[40rem]/identity:col-span-3">
                      <Field>
                        <FieldLabel htmlFor="inline-cpf">CPF</FieldLabel>
                        <MaskedInput mask="cpf" id="inline-cpf" name="cpf" defaultValue={student.cpf ?? ""} />
                      </Field>
                    </div>
                    <div className="@min-[27rem]/identity:col-span-6 @min-[40rem]/identity:col-span-2">
                      <DateField
                        id="inline-birth-date"
                        name="birth_date"
                        label="Data de nascimento"
                        defaultValue={dateValue(student.birth_date)}
                        max={today}
                      />
                    </div>
                    <div className="@min-[27rem]/identity:col-span-6 @min-[40rem]/identity:col-span-2">
                      <Field>
                        <FieldLabel htmlFor="inline-sex">Sexo</FieldLabel>
                        <Select name="sex" defaultValue={student.sex ?? ""}>
                          <SelectTrigger id="inline-sex" className="w-full">
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="feminino">Feminino</SelectItem>
                            <SelectItem value="masculino">Masculino</SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>
                    <div className="@min-[27rem]/identity:col-span-6 @min-[40rem]/identity:col-span-4">
                      <PhoneField
                        id="inline-whatsapp"
                        name="whatsapp"
                        label="WhatsApp"
                        defaultValue={student.whatsapp ?? ""}
                      />
                    </div>
                    <div className="@min-[27rem]/identity:col-span-12 @min-[40rem]/identity:col-span-5">
                      <Field>
                        <FieldLabel htmlFor="inline-guardian">Contato do responsável</FieldLabel>
                        <Input
                          id="inline-guardian"
                          name="guardian_contact"
                          defaultValue={student.guardian_contact ?? ""}
                          placeholder="Nome e telefone do responsável"
                        />
                      </Field>
                    </div>
                    <div className="@min-[27rem]/identity:col-span-12">
                      <AddressFields defaultValue={student.address} compact />
                    </div>
                  </div>
                </div>

                <div className="bg-muted p-5 space-y-4">
                  <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <Users className="size-4 text-muted-foreground" aria-hidden="true" /> Contato de emergência
                  </h3>
                  <div className="grid grid-cols-1 items-start gap-4 @min-[27rem]/identity:grid-cols-12">
                    <div className="@min-[27rem]/identity:col-span-12 @min-[40rem]/identity:col-span-5">
                      <Field>
                        <FieldLabel htmlFor="inline-em-name">Nome do contato</FieldLabel>
                        <Input id="inline-em-name" name="emergency_contact_name" defaultValue={student.emergency_contact_name ?? ""} />
                      </Field>
                    </div>
                    <div className="@min-[27rem]/identity:col-span-6 @min-[40rem]/identity:col-span-3">
                      <Field>
                        <FieldLabel htmlFor="inline-em-rel">Parentesco</FieldLabel>
                        <Input id="inline-em-rel" name="emergency_contact_relationship" defaultValue={student.emergency_contact_relationship ?? ""} />
                      </Field>
                    </div>
                    <div className="@min-[27rem]/identity:col-span-6 @min-[40rem]/identity:col-span-4">
                      <PhoneField
                        id="inline-em-phone"
                        name="emergency_contact_phone"
                        label="Telefone de emergência"
                        defaultValue={student.emergency_contact_phone ?? ""}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setEditingBlock(null)}>
                      Cancelar
                    </Button>
                    <FormSubmitButton size="sm" pendingLabel="Salvando…">
                      Salvar alterações
                    </FormSubmitButton>
                  </div>
                </div>
              </form>
            ) : (
              <>
                <div className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="flex items-center gap-2 text-lg font-semibold leading-snug text-foreground"><User className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />Identificação e contato</h2>
                      <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
                        Dados pessoais e canais de comunicação direta com o aluno ou responsáveis.
                      </p>
                    </div>
                    <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setEditingBlock("dados")}>
                      <SquarePenIcon className="size-3.5" aria-hidden="true" />
                      <span>Editar dados</span>
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-x-8 gap-y-5 @min-[27rem]/identity:grid-cols-2 @min-[40rem]/identity:grid-cols-3 text-sm">
                    <div className="space-y-0.5">
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Calendar className="size-3.5" aria-hidden="true" />Data de nascimento</span>
                      <span className="font-medium text-foreground">
                        {dateValue(student.birth_date)
                          ? <ReadableDate value={dateValue(student.birth_date)} />
                          : "—"}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Phone className="size-3.5" aria-hidden="true" />WhatsApp</span>
                      <span className="font-medium text-foreground">
                        {formatBrazilianPhone(student.whatsapp) || "—"}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs text-muted-foreground block">Contato do responsável</span>
                      <span className="font-medium text-foreground">{student.guardian_contact || "Não informado / próprio aluno"}</span>
                    </div>
                    <div className="space-y-0.5 @min-[27rem]/identity:col-span-2 @min-[40rem]/identity:col-span-3">
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5" aria-hidden="true" />Endereço</span>
                      <span className="font-medium text-foreground">{student.address || "—"}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-muted p-5 space-y-4">
                  <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <Users className="size-4 text-muted-foreground" aria-hidden="true" /> Contato de emergência
                  </h3>
                  <div className="grid grid-cols-1 gap-4 @min-[27rem]/identity:grid-cols-3 text-sm">
                    <div className="space-y-0.5">
                      <span className="text-xs text-muted-foreground block">Nome</span>
                      <span className="font-medium text-foreground">{student.emergency_contact_name || "—"}</span>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs text-muted-foreground block">Parentesco</span>
                      <span className="font-medium text-foreground">{student.emergency_contact_relationship || "—"}</span>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs text-muted-foreground block">Telefone de emergência</span>
                      <span className="font-medium text-foreground">
                        {formatBrazilianPhone(student.emergency_contact_phone) || "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        <section id="treino" aria-label="Treino e acesso" className={cn("@container/training min-w-0 scroll-mt-24", styles.training)}>
          <div className="overflow-hidden rounded-xl bg-card shadow-xs divide-y divide-border">
            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-semibold leading-snug text-foreground"><Award className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />Treino e graduação</h2>
                {editingBlock !== "treino" ? (
                  <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setEditingBlock("treino")}>
                    <SquarePenIcon className="size-3.5" aria-hidden="true" />
                    <span>Editar treino</span>
                  </Button>
                ) : null}
              </div>

              {editingBlock === "treino" ? (
                <form action={adminUpdateStudentAction} className="space-y-4">
                  <input type="hidden" name="student_id" value={student.$id} />
                  <input type="hidden" name="full_name" value={student.full_name} />
                  <input type="hidden" name="cpf" value={student.cpf ?? ""} />
                  <input type="hidden" name="birth_date" value={dateValue(student.birth_date)} />
                  <input type="hidden" name="sex" value={student.sex ?? ""} />
                  <input type="hidden" name="whatsapp" value={student.whatsapp ?? ""} />
                  <input type="hidden" name="guardian_contact" value={student.guardian_contact ?? ""} />
                  <input type="hidden" name="address" value={student.address ?? ""} />
                  <input type="hidden" name="emergency_contact_name" value={student.emergency_contact_name ?? ""} />
                  <input type="hidden" name="emergency_contact_relationship" value={student.emergency_contact_relationship ?? ""} />
                  <input type="hidden" name="emergency_contact_phone" value={student.emergency_contact_phone ?? ""} />
                  <input type="hidden" name="health_condition" value={student.health_condition ?? ""} />
                  <input type="hidden" name="health_details" value={student.health_details ?? ""} />
                  <input type="hidden" name="medications" value={student.medications ?? ""} />
                  <input type="hidden" name="allergies" value={student.allergies ?? ""} />
                  <input type="hidden" name="injuries" value={student.injuries ?? ""} />

                  <div className="grid grid-cols-1 items-start gap-4 @min-[27rem]/training:grid-cols-3">
                    <Field>
                      <FieldLabel htmlFor="inline-class">Turma</FieldLabel>
                      <Select name="training_class_id" defaultValue={student.training_class_id ?? ""}>
                        <SelectTrigger id="inline-class" className="w-full">
                          <SelectValue placeholder="Selecione a turma" />
                        </SelectTrigger>
                        <SelectContent>
                          {classes.map((c) => (
                            <SelectItem key={c.$id} value={c.$id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                    <GraduationFields defaultRankKey={student.rank_key} />
                    <DateField
                      id="inline-started-at-tkd"
                      name="started_at_tkd"
                      label="Início no Taekwondo"
                      defaultValue={dateValue(student.started_at_tkd)}
                      max={today}
                    />
                  </div>

                  <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setEditingBlock(null)}>
                      Cancelar
                    </Button>
                    <FormSubmitButton size="sm" pendingLabel="Salvando…">
                      Salvar alterações
                    </FormSubmitButton>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 gap-4 @min-[27rem]/training:grid-cols-3 text-sm">
                  <div className="space-y-0.5">
                    <span className="text-xs text-muted-foreground block">Turma</span>
                    <span className="font-medium text-foreground">{student.training_class || "—"}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-xs text-muted-foreground block">Graduação atual</span>
                    <div className="pt-0.5">
                      <BeltBadge rankKey={student.rank_key} size="sm" />
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-xs text-muted-foreground block">Início no taekwondo</span>
                    <span className="font-medium text-foreground">
                      {dateValue(student.started_at_tkd)
                        ? <ReadableDate value={dateValue(student.started_at_tkd)} />
                        : "—"}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Ciclo mensal de acesso ao app */}
            {accessState ? (
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-foreground">Acesso ao aplicativo</h3>
                    <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
                      O aplicativo fecha automaticamente 30 dias após o último pagamento confirmado, salvo liberação manual.
                    </p>
                  </div>
                  <StatusBadge tone={accessToneMap[accessState.status]}>
                    {accessStatusLabel(accessState)}
                  </StatusBadge>
                </div>

                <dl className="grid grid-cols-1 gap-3 @min-[27rem]/training:grid-cols-3 rounded-lg bg-muted p-4 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Último pagamento</dt>
                    <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                      {accessState.lastPaidAt ? formatBusinessDateBr(accessState.lastPaidAt) : "Sem registro"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Acesso válido até</dt>
                    <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                      {accessState.accessValidUntil ? formatBusinessDateBr(accessState.accessValidUntil) : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Liberação manual</dt>
                    <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                      {accessState.overrideUntil ? formatBusinessDateBr(accessState.overrideUntil) : "Inativa"}
                    </dd>
                  </div>
                </dl>

                <form action={setAccessOverrideAction} className="flex flex-wrap items-end gap-3 pt-2">
                  <input type="hidden" name="student_id" value={student.$id} />
                  <div className="w-full sm:max-w-xs">
                    <DateField
                      id="access-override-until"
                      name="access_override_until"
                      label="Liberar acesso manualmente até (opcional)"
                      defaultValue={dateValue(enrollment.access_override_until)}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <FormSubmitButton variant="outline" size="sm" className="min-h-10" pendingLabel="Salvando…">
                      Salvar liberação temporária
                    </FormSubmitButton>
                    {enrollment.access_override_until ? (
                      <FormSubmitButton
                        name="clear_override"
                        value="1"
                        variant="ghost"
                        size="sm"
                        className="min-h-10 text-destructive"
                        pendingLabel="Removendo…"
                      >
                        Remover liberação manual
                      </FormSubmitButton>
                    ) : null}
                  </div>
                </form>
              </div>
            ) : null}
          </div>
        </section>

        <section id="saude" aria-label="Saúde" className={cn("@container/health min-w-0 scroll-mt-24", styles.health)}>
          <div className="overflow-hidden rounded-xl bg-card shadow-xs divide-y divide-border">
            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-semibold leading-snug text-foreground"><HeartPulse className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />Cuidados de saúde declarados</h2>
                  <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
                    Informações fornecidas na ficha de matrícula para segurança nos treinos.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {student.health_condition === "yes" ? (
                    <Badge variant="destructive" className="gap-1">
                      <AlertTriangle className="size-3" aria-hidden="true" />
                      Condição informada
                    </Badge>
                  ) : student.health_condition === "no" ? (
                    <Badge variant="outline" className="gap-1 text-success-foreground bg-success-soft">
                      <CheckCircle2 className="size-3" aria-hidden="true" />
                      Sem restrições
                    </Badge>
                  ) : <StatusBadge tone="neutral">Saúde não informada</StatusBadge>}
                  {editingBlock !== "saude" ? (
                    <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setEditingBlock("saude")}>
                      <SquarePenIcon className="size-3.5" aria-hidden="true" />
                      <span>Editar saúde</span>
                    </Button>
                  ) : null}
                </div>
              </div>

              {editingBlock === "saude" ? (
                <form action={adminUpdateStudentAction} className="space-y-4">
                  <input type="hidden" name="student_id" value={student.$id} />
                  <input type="hidden" name="full_name" value={student.full_name} />
                  <input type="hidden" name="cpf" value={student.cpf ?? ""} />
                  <input type="hidden" name="birth_date" value={dateValue(student.birth_date)} />
                  <input type="hidden" name="sex" value={student.sex ?? ""} />
                  <input type="hidden" name="whatsapp" value={student.whatsapp ?? ""} />
                  <input type="hidden" name="guardian_contact" value={student.guardian_contact ?? ""} />
                  <input type="hidden" name="address" value={student.address ?? ""} />
                  <input type="hidden" name="emergency_contact_name" value={student.emergency_contact_name ?? ""} />
                  <input type="hidden" name="emergency_contact_relationship" value={student.emergency_contact_relationship ?? ""} />
                  <input type="hidden" name="emergency_contact_phone" value={student.emergency_contact_phone ?? ""} />
                  <input type="hidden" name="started_at_tkd" value={dateValue(student.started_at_tkd)} />
                  <input type="hidden" name="training_class_id" value={student.training_class_id ?? ""} />
                  <input type="hidden" name="rank_key" value={student.rank_key ?? ""} />

                  <Field className="w-full sm:max-w-xs">
                    <FieldLabel htmlFor="inline-health-condition">
                      Possui condição de saúde ou restrição médica?
                    </FieldLabel>
                    <Select
                      name="health_condition"
                      value={hasHealthCondition}
                      onValueChange={setHasHealthCondition}
                    >
                      <SelectTrigger id="inline-health-condition" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="no">Não possui restrições</SelectItem>
                        <SelectItem value="yes">Sim, possui condição/restrição</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>

                  {hasHealthCondition === "yes" ? (
                    <div className="grid grid-cols-1 gap-4 @min-[27rem]/health:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="inline-health-details">Detalhes da condição</FieldLabel>
                        <Textarea
                          id="inline-health-details"
                          name="health_details"
                          defaultValue={student.health_details ?? ""}
                          rows={2}
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="inline-medications">Medicamentos em uso</FieldLabel>
                        <Textarea
                          id="inline-medications"
                          name="medications"
                          defaultValue={student.medications ?? ""}
                          rows={2}
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="inline-allergies">Alergias</FieldLabel>
                        <Textarea
                          id="inline-allergies"
                          name="allergies"
                          defaultValue={student.allergies ?? ""}
                          rows={2}
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="inline-injuries">Lesões anteriores</FieldLabel>
                        <Textarea
                          id="inline-injuries"
                          name="injuries"
                          defaultValue={student.injuries ?? ""}
                          rows={2}
                        />
                      </Field>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setEditingBlock(null)}>
                      Cancelar
                    </Button>
                    <FormSubmitButton size="sm" pendingLabel="Salvando…">
                      Salvar alterações
                    </FormSubmitButton>
                  </div>
                </form>
              ) : student.health_condition === "yes" ? (
                <div className="space-y-3 rounded-lg bg-warning-soft p-4 text-sm">
                  {student.health_details ? (
                    <div>
                      <span className="text-xs font-medium text-muted-foreground block">Detalhes da condição</span>
                      <p className="font-medium text-foreground mt-0.5">{student.health_details}</p>
                    </div>
                  ) : null}
                  <div className="grid grid-cols-1 gap-3 @min-[27rem]/health:grid-cols-3 pt-1">
                    <div>
                      <span className="text-xs font-medium text-muted-foreground block">Medicamentos</span>
                      <span className="text-foreground">{student.medications || "Nenhum informado"}</span>
                    </div>
                    <div>
                      <span className="text-xs font-medium text-muted-foreground block">Alergias</span>
                      <span className="text-foreground">{student.allergies || "Nenhuma informada"}</span>
                    </div>
                    <div>
                      <span className="text-xs font-medium text-muted-foreground block">Lesões ou Restrições</span>
                      <span className="text-foreground">{student.injuries || "Nenhuma informada"}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {student.health_condition === "no" ? "O aluno declarou não possuir condições crônicas ou restrições especiais na ficha de cadastro." : "As informações de saúde ainda não foram preenchidas na ficha."}
                </p>
              )}
            </div>

            {/* Questionário PAR-Q */}
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 text-lg font-semibold leading-snug text-foreground"><HeartPulse className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />Questionário de saúde (PAR-Q)</h3>
                  <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
                    Questionário de prontidão para atividade física com validade de 12 meses.
                  </p>
                </div>
                {parqAssessment ? (
                  <StatusBadge tone={parqToneMap[parqAssessment.status]}>
                    {PARQ_STATUS_LABELS[parqAssessment.status]}
                  </StatusBadge>
                ) : null}
              </div>

              {parqAssessment && parqAssessment.signedAt ? (
                <div className="space-y-3 rounded-lg bg-muted p-4 text-sm">
                  <div className="grid grid-cols-1 gap-3 @min-[27rem]/health:grid-cols-3">
                    <div>
                      <span className="text-xs text-muted-foreground block">Assinado em</span>
                      <span className="font-medium tabular-nums text-foreground">
                        <ReadableDate value={parqAssessment.signedAt} />
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block">Válido até</span>
                      <span className="font-medium tabular-nums text-foreground">
                        <ReadableDate value={parqAssessment.expiresAt} />
                        {parqAssessment.daysUntilExpiration != null
                          ? parqAssessment.daysUntilExpiration < 0
                            ? ` (vencido)`
                            : ` (restam ${parqAssessment.daysUntilExpiration} dias)`
                          : ""}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block">Assinado por</span>
                      <span className="font-medium text-foreground">
                        {parqAssessment.signerName || "—"}
                      </span>
                    </div>
                  </div>

                  {parqAssessment.hasYesAnswer ? (
                    <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-warning-foreground">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>
                        Respondeu <strong>&quot;Sim&quot;</strong> nas perguntas{" "}
                        <span className="font-semibold tabular-nums">
                          {parqAssessment.yesQuestionNumbers.join(", ")}
                        </span>
                        . Requer atenção e validação de atestado médico.
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <CheckCircle2 className="size-4 text-success shrink-0" aria-hidden="true" />
                      <span>Todas as 10 perguntas respondidas com &quot;Não&quot;.</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Questionário anual de prontidão física ainda não preenchido.
                </p>
              )}
            </div>
          </div>
        </section>

        <section id="documentos" aria-label="Documentos" className={cn("@container/documents min-w-0 scroll-mt-24", styles.documents)}>
          <div className="grid divide-y divide-border overflow-hidden rounded-xl bg-card shadow-xs @min-[36rem]/documents:grid-cols-2 @min-[36rem]/documents:divide-x @min-[36rem]/documents:divide-y-0">
            {/* Foto do Aluno */}
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Foto do aluno (identificação)</h3>
                  <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
                    Utilizada na carteirinha digital, chamadas e perfil do praticante.
                  </p>
                </div>
                {profilePhoto ? (
                  <Badge variant="outline" className="text-success bg-success/10">
                    Cadastrada
                  </Badge>
                ) : (
                  <Badge variant="destructive">Pendente</Badge>
                )}
              </div>
              {profilePhoto ? (
                <Attachment className="w-full border-0 bg-transparent has-data-[slot=attachment-content]:p-0 has-data-[slot=attachment-media]:p-0">
                  <AttachmentMedia>
                    <ImageIcon aria-hidden="true" />
                  </AttachmentMedia>
                  <AttachmentContent>
                    <AttachmentTitle>
                      {profilePhoto.original_name || "Foto de identificação"}
                    </AttachmentTitle>
                    <AttachmentDescription>
                      Item cadastral do aluno
                    </AttachmentDescription>
                  </AttachmentContent>
                  <AttachmentActions>
                    <AttachmentAction asChild size="sm" variant="outline">
                      <Link
                        href={`/api/student-documents/${profilePhoto.$id}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink aria-hidden="true" />
                        Visualizar imagem original
                      </Link>
                    </AttachmentAction>
                  </AttachmentActions>
                </Attachment>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhuma foto enviada até o momento.</p>
              )}
            </div>

            {/* Atestado médico */}
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Atestado médico</h3>
                  <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
                    Requer aprovação formal da administração para liberação de contratos e treinos.
                  </p>
                </div>
                {medicalCertificate ? (
                  <StatusBadge
                    tone={
                      medicalCertificate.status === "approved"
                        ? "success"
                        : medicalCertificate.status === "rejected"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {medicalCertificate.status === "approved"
                      ? "Aprovado"
                      : medicalCertificate.status === "rejected"
                        ? "Precisa de correção"
                        : "Aguardando análise"}
                  </StatusBadge>
                ) : (
                  <Badge variant="outline" className="text-muted-foreground">
                    Não enviado
                  </Badge>
                )}
              </div>

              {medicalCertificate ? (
                <Attachment className="w-full border-0 bg-transparent has-data-[slot=attachment-content]:p-0 has-data-[slot=attachment-media]:p-0">
                  <AttachmentMedia>
                    <FileText aria-hidden="true" />
                  </AttachmentMedia>
                  <AttachmentContent>
                    <AttachmentTitle>
                      {medicalCertificate.original_name || "Atestado médico enviado"}
                    </AttachmentTitle>
                    <AttachmentDescription>
                      {medicalCertificate.status === "approved"
                        ? "Validado pela administração"
                        : medicalCertificate.status === "rejected"
                          ? "Aguardando novo envio pelo aluno"
                          : "Aguardando conferência"}
                    </AttachmentDescription>
                  </AttachmentContent>
                  <AttachmentActions>
                    <AttachmentAction asChild size="sm" variant="outline">
                      <Link
                        href={`/api/student-documents/${medicalCertificate.$id}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink aria-hidden="true" />
                        Abrir documento
                      </Link>
                    </AttachmentAction>
                  </AttachmentActions>
                </Attachment>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum atestado médico anexado.</p>
              )}

              {medicalCertificate && medicalCertificate.status !== "approved" ? (
                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <form action={reviewDocumentAction}>
                    <input type="hidden" name="student_id" value={student.$id} />
                    <input type="hidden" name="document_id" value={medicalCertificate.$id} />
                    <input type="hidden" name="decision" value="approved" />
                    <FormSubmitButton variant="outline" className="min-h-11" size="sm" pendingLabel="Aprovando…">
                      <CheckIcon aria-hidden="true" />
                      Aprovar atestado
                    </FormSubmitButton>
                  </form>

                  <ResponsiveDialog
                    trigger={
                      <Button className="min-h-11 text-destructive" variant="outline" size="sm">
                        <XIcon aria-hidden="true" />
                        Reprovar
                      </Button>
                    }
                    title="Reprovar atestado médico?"
                    description="Informe o motivo da reprovação para que o aluno ou responsável possa enviar um documento legível ou atualizado."
                  >
                    <form action={reviewDocumentAction} className="space-y-4 pt-2">
                      <input type="hidden" name="student_id" value={student.$id} />
                      <input type="hidden" name="document_id" value={medicalCertificate.$id} />
                      <input type="hidden" name="decision" value="rejected" />
                      <Field>
                        <FieldLabel htmlFor="document-reason">Motivo da reprovação</FieldLabel>
                        <Input
                          id="document-reason"
                          name="reason"
                          placeholder="Ex.: Imagem ilegível, sem CRM ou vencido"
                          className="h-11"
                          required
                        />
                      </Field>
                      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                        <SheetClose asChild>
                          <Button type="button" variant="outline" className="min-h-11">
                            Cancelar
                          </Button>
                        </SheetClose>
                        <FormSubmitButton
                          variant="destructive"
                          className="min-h-11"
                          pendingLabel="Reprovando…"
                        >
                          Confirmar reprovação
                        </FormSubmitButton>
                      </div>
                    </form>
                  </ResponsiveDialog>
                </div>
              ) : medicalCertificate?.status === "approved" ? (
                <div className="flex items-center gap-1.5 pt-1 text-sm text-muted-foreground">
                  <CheckCircle2 className="size-3.5 text-success" aria-hidden="true" />
                  <span>Atestado validado e arquivado com sucesso.</span>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <section id="contrato" aria-label="Contrato" className={cn("min-w-0 scroll-mt-24", styles.contract)}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Coluna 1: Condições Contratuais e Valores */}
            <div className={cn(decisionOnTop ? "lg:col-span-12" : "lg:col-span-7", "overflow-hidden rounded-xl bg-card shadow-xs divide-y divide-border")}>
              <section className="p-5 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-foreground">Condições do contrato</h2>
                  <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
                    Valores, descontos e vigência do contrato. Ajuste e salve para atualizar os termos.
                  </p>
                </div>

                <form action={saveFinancialReviewAction} className="space-y-4">
                  <input type="hidden" name="student_id" value={student.$id} />

                  <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
                    <Field>
                      <FieldLabel htmlFor="review-monthly-fee">Mensalidade (R$)</FieldLabel>
                      <Input
                        id="review-monthly-fee"
                        name="monthly_fee_reais"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        placeholder="Ex.: 150,00"
                        defaultValue={centsToReaisInput(enrollment.monthly_fee_cents ?? defaultMonthlyFeeCents)}
                        required
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="review-discount">Desconto (R$)</FieldLabel>
                      <Input
                        id="review-discount"
                        name="discount_reais"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        placeholder="0,00"
                        defaultValue={centsToReaisInput(enrollment.discount_cents ?? 0)}
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="review-due-day">Vencimento aprovado</FieldLabel>
                      <Select name="approved_due_day" defaultValue={String(dueDay)} required>
                        <SelectTrigger id="review-due-day" className="w-full">
                          <SelectValue placeholder="Selecione o dia" />
                        </SelectTrigger>
                        <SelectContent>
                          {(dueDayOptions.includes(dueDay) ? dueDayOptions : [...dueDayOptions, dueDay].sort((a, b) => a - b)).map((day) => (
                            <SelectItem key={day} value={String(day)}>
                              Dia {day}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
                    <DateField
                      id="review-first-due"
                      name="first_due_date"
                      label="Primeiro vencimento"
                      defaultValue={defaultFirstDueDate}
                      required
                    />

                    <DateField
                      id="review-contract-start"
                      name="contract_start"
                      label="Início do contrato"
                      defaultValue={contractDates.start}
                      required
                    />

                    <DateField
                      id="review-contract-end"
                      name="contract_end"
                      label={`Fim do contrato (${contractDurationMonths === 12 ? "1 ano" : `${contractDurationMonths} meses`})`}
                      defaultValue={contractDates.end}
                      required
                    />
                  </div>

                  <Separator />

                  <div className="flex justify-end">
                    <FormSubmitButton variant="outline" className="min-h-11 w-full sm:w-auto" pendingLabel="Salvando condições…">
                      Salvar condições contratuais
                    </FormSubmitButton>
                  </div>
                </form>
              </section>

              {/* Histórico de Análises */}
              <section className="px-5 py-2">
                <Accordion type="single" collapsible>
                  <AccordionItem value="history" className="border-b-0">
                    <AccordionTrigger className="text-sm font-medium">
                      Histórico da análise ({reviews.length})
                    </AccordionTrigger>
                    <AccordionContent className="space-y-3 pt-2">
                      {reviews.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Nenhuma análise registrada.</p>
                      ) : (
                        reviews.map((review) => (
                          <div key={String(review.$id)} className="border-l-2 pl-3 text-sm">
                            <p className="font-medium">{REVIEW_ACTION_LABELS[String(review.action)] ?? "Alteração na ficha"}</p>
                            <p className="text-muted-foreground text-xs">
                              {new Date(String(review.created_at)).toLocaleString("pt-BR")}
                              {review.notes ? ` · ${String(review.notes)}` : ""}
                            </p>
                          </div>
                        ))
                      )}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </section>
            </div>

            {decisionOnTop ? null : decisionPanel}
          </div>
        </section>
      </div>
    </div>
  );
}
