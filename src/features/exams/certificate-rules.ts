export const CERTIFICATE_LABELS = {
  pending: "Aguardando conferência",
  verified: "Dados conferidos",
  issued: "Emitido",
  delivered: "Entregue"
} as const;

export type CertificateStatus = keyof typeof CERTIFICATE_LABELS;

export function certificateTransition(current: CertificateStatus | null | undefined, next: CertificateStatus): CertificateStatus {
  const status = current ?? "pending";
  if (next === status || next === "verified") return next;
  if (status === "verified" && next === "issued") return next;
  if (status === "issued" && next === "delivered") return next;
  throw new Error("certificate_invalid_transition");
}
