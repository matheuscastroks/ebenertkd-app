import { expect, it } from "vitest";
import type { ExamParticipant } from "./types";
import { beltOrdersCsv } from "./belt-order-rules";

it("consolida apenas pedidos conferidos da mesma faixa, modelo, tamanho e referência", () => {
  const checked = {
    status: "registered", target_rank_key: "gub-8", belt_order_confirmed_at: "2026-11-30T12:00:00Z",
    belt_order_model: "Ponteira; dupla", belt_order_length_cm: 240, belt_order_supplier_reference: "=1+1"
  } as ExamParticipant;
  const csv = beltOrdersCsv([
    checked, { ...checked },
    { ...checked, target_rank_key: "gub-7" },
    { ...checked, belt_order_confirmed_at: null },
    { ...checked, status: "cancelled" }
  ], (rank) => rank);
  expect(csv.split("\r\n").slice(1)).toEqual([
    'gub-7;"Ponteira; dupla";240;\'=1+1;1',
    'gub-8;"Ponteira; dupla";240;\'=1+1;2'
  ]);
});
