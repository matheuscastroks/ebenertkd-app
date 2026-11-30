import { describe, expect, it } from "vitest";
import { eventInputSchema, validateSocialEventViability } from "./schemas";
import { socialEventProgress } from "./social-event-viability";

describe("viabilidade de evento social", () => {
  it("conta vagas confirmadas e recebimentos efetivos, sem incluir revisão ou estorno", () => {
    const rows = [
      { registration: { status: "confirmed", companions: 2 }, charge: { $id: "paid", status: "paid" } },
      { registration: { status: "pending_approval", companions: 1 }, charge: { $id: "proof", status: "proof_under_review" } },
      { registration: { status: "waitlisted", companions: 1 }, charge: null },
      { registration: { status: "cancelled", companions: 0, financial_decision: "future_credit" }, charge: { $id: "credit", status: "paid" } }
    ] as const;
    const payments = [
      { charge_id: "paid", amount_cents: 21000, status: "confirmed" },
      { charge_id: "paid", amount_cents: 21000, status: "reversed" },
      { charge_id: "proof", amount_cents: 7000, status: "confirmed" },
      { charge_id: "credit", amount_cents: 7000, status: "confirmed" }
    ] as const;

    expect(socialEventProgress({ minimum_attendees: 3, minimum_raised_cents: 25000 }, rows, payments))
      .toEqual({ participantsConfirmed: 3, receivedCents: 21000, requirementsMet: false });
    expect(socialEventProgress({ minimum_raised_cents: 20000 }, rows, payments).requirementsMet).toBe(true);
    expect(socialEventProgress({}, rows, payments).requirementsMet).toBeNull();
  });
});

describe("configuração de metas", () => {
  const base = { eventType: "social", title: "Confraternização", startsDate: "2026-12-05", startsTime: "12:00", options: [{ label: "Participante" }] };

  it("aceita meta de pessoas ou de arrecadação com uma data de decisão", () => {
    expect(eventInputSchema.safeParse({ ...base, viability: { minimumAttendees: 18, decisionOn: "2026-12-02" } }).success).toBe(true);
    expect(eventInputSchema.safeParse({ ...base, viability: { minimumRaisedCents: 140000, decisionOn: "2026-12-02" } }).success).toBe(true);
    expect(eventInputSchema.safeParse({ ...base, viability: { minimumAttendees: 18 } }).success).toBe(false);
    expect(eventInputSchema.safeParse({ ...base, eventType: "seminar", viability: { minimumAttendees: 18, decisionOn: "2026-12-02" } }).success).toBe(false);
  });

  it("recusa prazo após o evento e mínimo de pessoas acima da lotação", () => {
    expect(() => validateSocialEventViability({ decisionOn: "2026-12-06", minimumAttendees: 25 }, "2026-12-05", 45)).toThrow("event_viability_date");
    expect(() => validateSocialEventViability({ decisionOn: "2026-12-02", minimumAttendees: 46 }, "2026-12-05", 45)).toThrow("event_viability_capacity");
  });
});
