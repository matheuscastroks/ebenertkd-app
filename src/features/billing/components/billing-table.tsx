"use client";

import { useEffect } from "react";

import { ResponsiveDataView } from "@/components/shared/responsive-data-view";
import { SortableTableHead } from "@/components/shared/sortable-table-head";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChargeActions } from "@/features/billing/components/charge-actions";
import { StudentAvatar } from "@/features/students/components/student-avatar";
import type { Charge, Payment, PaymentProof } from "@/features/billing/types";
import { formatCompetence } from "@/features/billing/format-competence";
import { chargeTitle } from "@/features/billing/components/charge-title";
import { useTableSort } from "@/hooks/use-table-sort";

const money = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value / 100);

const statuses: Record<string, { label: string; tone: StatusTone }> = {
  pending: { label: "A vencer", tone: "warning" },
  proof_under_review: { label: "Para conferir", tone: "info" },
  paid: { label: "Paga", tone: "success" },
  overdue: { label: "Em atraso", tone: "danger" },
  cancelled: { label: "Cancelada", tone: "neutral" },
};

function BillingStatus({ value }: { value: string }) {
  const item = statuses[value] ?? { label: value, tone: "neutral" as const };
  return <StatusBadge tone={item.tone}>{item.label}</StatusBadge>;
}

type BillingSortKey = "student" | "competence" | "due_date" | "amount" | "status";

export function BillingTable({
  charges,
  names,
  photosByStudent,
  proofsByCharge,
  payments,
}: {
  charges: Charge[];
  names: Map<string, string>;
  photosByStudent: Map<string, string>;
  proofsByCharge: Map<string, PaymentProof>;
  payments: Payment[];
}) {
  useEffect(() => {
    const revealCharge = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (!hash.startsWith("cobranca-")) return;
      const target = window.matchMedia("(max-width: 767px)").matches ? hash.replace("cobranca-", "cobranca-mobile-") : hash;
      document.getElementById(target)?.scrollIntoView({ block: "center" });
    };
    revealCharge();
    window.addEventListener("hashchange", revealCharge);
    return () => window.removeEventListener("hashchange", revealCharge);
  }, [charges]);

  const {
    sortedItems,
    sortKey,
    sortDirection,
    toggleSort,
  } = useTableSort<Charge, BillingSortKey>(charges, {
    comparators: {
      student: (a, b) => {
        const nameA = names.get(a.student_id) ?? "";
        const nameB = names.get(b.student_id) ?? "";
        return nameA.localeCompare(nameB, "pt-BR");
      },
      competence: (a, b) => a.competence.localeCompare(b.competence, "pt-BR"),
      due_date: (a, b) =>
        new Date(a.due_date).getTime() - new Date(b.due_date).getTime(),
      amount: (a, b) => a.amount_cents - b.amount_cents,
      status: (a, b) => {
        const labelA = statuses[a.status]?.label ?? a.status;
        const labelB = statuses[b.status]?.label ?? b.status;
        return labelA.localeCompare(labelB, "pt-BR");
      },
    },
  });

  const action = (charge: Charge) => (
    <ChargeActions
      charge={charge}
      studentName={names.get(charge.student_id) ?? "Aluno"}
      proof={proofsByCharge.get(charge.$id)}
      payment={payments.find((item) => item.charge_id === charge.$id && item.status === "confirmed")}
    />
  );

  return (
    <ResponsiveDataView
      desktop={
        <div className="overflow-hidden rounded-xl bg-card shadow-xs">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <SortableTableHead
                  title="Aluno"
                  sortKey="student"
                  currentSortKey={sortKey}
                  currentDirection={sortDirection}
                  onToggle={toggleSort}
                />
                <SortableTableHead
                  title="Competência"
                  sortKey="competence"
                  currentSortKey={sortKey}
                  currentDirection={sortDirection}
                  onToggle={toggleSort}
                />
                <SortableTableHead
                  title="Vencimento"
                  sortKey="due_date"
                  currentSortKey={sortKey}
                  currentDirection={sortDirection}
                  onToggle={toggleSort}
                />
                <SortableTableHead
                  title="Valor" className="text-right [&_button]:ml-auto"
                  sortKey="amount"
                  currentSortKey={sortKey}
                  currentDirection={sortDirection}
                  onToggle={toggleSort}
                />
                <SortableTableHead
                  title="Status"
                  sortKey="status"
                  currentSortKey={sortKey}
                  currentDirection={sortDirection}
                  onToggle={toggleSort}
                />
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="t-stagger">
              {sortedItems.map((charge) => (
                <TableRow id={`cobranca-${charge.$id}`} key={charge.$id} className="t-interactive-row hover:bg-muted/20">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <StudentAvatar
                        name={names.get(charge.student_id) ?? "Aluno"}
                        photoDocumentId={photosByStudent.get(charge.student_id)}
                        size="sm"
                      />
                      <div className="min-w-28 max-w-64 whitespace-normal [overflow-wrap:anywhere]">
                        <p className="font-semibold text-foreground text-sm">
                          {names.get(charge.student_id) ?? "Aluno"}
                        </p>
                        <p className="text-sm text-muted-foreground">{chargeTitle(charge)}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{formatCompetence(charge.competence)}</TableCell>
                  <TableCell className="text-sm tabular-nums">
                    {new Date(charge.due_date).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                  </TableCell>
                  <TableCell className="font-semibold tabular-nums text-sm text-right">
                    {money(charge.amount_cents)}
                  </TableCell>
                  <TableCell>
                    <BillingStatus value={charge.status} />
                  </TableCell>
                  <TableCell className="text-right">{action(charge)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      }
      mobile={
        <div className="t-stagger space-y-3">
          {sortedItems.map((charge) => (
            <Card id={`cobranca-mobile-${charge.$id}`} key={charge.$id} size="sm">
              <CardContent className="space-y-3 px-4">
                <div className="flex items-start gap-3">
                  <StudentAvatar
                    name={names.get(charge.student_id) ?? "Aluno"}
                    photoDocumentId={photosByStudent.get(charge.student_id)}
                    size="sm"
                  />
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <p className="font-semibold text-foreground text-base leading-snug">
                      {names.get(charge.student_id) ?? "Aluno"}
                    </p>
                    <p className="text-sm text-muted-foreground">{chargeTitle(charge)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xl font-semibold tabular-nums text-foreground">
                    {money(charge.amount_cents)}
                  </p>
                  <BillingStatus value={charge.status} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border pt-2">
                  <p className="text-sm text-muted-foreground">
                    Vencimento <span className="block font-medium tabular-nums text-foreground">{new Date(charge.due_date).toLocaleDateString("pt-BR", { timeZone: "UTC" })}</span>
                  </p>
                  {action(charge)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      }
    />
  );
}
