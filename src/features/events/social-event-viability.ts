import type { Charge, Payment } from "@/features/billing/types";
import type { EventRegistration } from "./types";

type Goals = {
  minimum_attendees?: number | null;
  minimum_raised_cents?: number | null;
};

type ViabilityRegistration = {
  registration: Pick<EventRegistration, "status" | "companions" | "financial_decision">;
  charge?: Pick<Charge, "$id" | "status"> | null;
};

export function socialEventProgress(
  goals: Goals,
  rows: readonly ViabilityRegistration[],
  payments: readonly Pick<Payment, "charge_id" | "amount_cents" | "status">[]
) {
  const reserved = new Set<EventRegistration["status"]>(["confirmed", "checked_in", "completed"]);
  const participantsConfirmed = rows.reduce((total, { registration }) => (
    reserved.has(registration.status) ? total + 1 + registration.companions : total
  ), 0);
  const paidChargeIds = new Set(rows.flatMap(({ charge, registration }) => (
    charge?.status === "paid" && registration.financial_decision !== "future_credit" ? [charge.$id] : []
  )));
  const receivedCents = payments.reduce((total, payment) => (
    payment.status === "confirmed" && paidChargeIds.has(payment.charge_id) ? total + payment.amount_cents : total
  ), 0);
  const requirementsMet = goals.minimum_attendees || goals.minimum_raised_cents
    ? participantsConfirmed >= (goals.minimum_attendees ?? 0) && receivedCents >= (goals.minimum_raised_cents ?? 0)
    : null;

  return { participantsConfirmed, receivedCents, requirementsMet };
}
