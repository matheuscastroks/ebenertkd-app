export type SharedItemType = "evento" | "exame" | "pagamento";

const idPattern = "[A-Za-z0-9][A-Za-z0-9._-]{0,35}";
const itemPattern = new RegExp("^/compartilhar/(evento|exame|pagamento)/(" + idPattern + ")$");
const paymentDirectory = "/compartilhar/pagamentos";

export function parseSharedPath(value: unknown): { type: SharedItemType; id: string } | { type: "pagamentos" } | null {
  if (value === paymentDirectory) return { type: "pagamentos" };
  if (typeof value !== "string") return null;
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
