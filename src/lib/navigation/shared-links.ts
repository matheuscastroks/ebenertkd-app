export type SharedItemType = "evento" | "exame" | "pagamento";

const idPattern = "[A-Za-z0-9][A-Za-z0-9._-]{0,35}";
const itemPattern = new RegExp("^/compartilhar/(evento|exame|pagamento)/(" + idPattern + ")$");
const paymentDirectory = "/compartilhar/pagamentos";
const enrollmentPath = "/compartilhar/matricula";
const dependentEnrollment = new RegExp("^" + enrollmentPath + "/(" + idPattern + ")$");
const referralPattern = /^\/compartilhar\/indicacao\/([a-f\d]{12})$/;

export function parseSharedPath(value: unknown): { type: SharedItemType; id: string } | { type: "pagamentos" } | { type: "matricula"; profileId?: string } | { type: "indicacao"; code: string } | null {
  if (value === paymentDirectory) return { type: "pagamentos" };
  if (value === enrollmentPath) return { type: "matricula" };
  if (typeof value !== "string") return null;
  const dependent = dependentEnrollment.exec(value);
  if (dependent?.[0] === value) return { type: "matricula", profileId: dependent[1] };
  const referral = referralPattern.exec(value);
  if (referral?.[0] === value) return { type: "indicacao", code: referral[1] };
  const match = itemPattern.exec(value);
  if (!match || match[0] !== value) return null;
  return { type: match[1] as SharedItemType, id: match[2] };
}

export function normalizeSharedPath(value: unknown): string | null {
  return typeof value === "string" && parseSharedPath(value) ? value : null;
}

export function sharedPath(type: "pagamentos"): string;
export function sharedPath(type: SharedItemType, id: string): string;
export function sharedPath(type: SharedItemType | "pagamentos", id?: string) {
  return type === "pagamentos" ? paymentDirectory : "/compartilhar/" + type + "/" + encodeURIComponent(id ?? "");
}
