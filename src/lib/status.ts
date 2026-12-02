export type DocumentKind = "QUOTE" | "ORDER" | "EXPENSE";

export const QUOTE_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ["PENDING"],
  PENDING: ["APPROVED", "REJECTED"],
  REJECTED: ["PENDING"],
  APPROVED: ["CONVERTED"],
  CONVERTED: [],
};

export const ORDER_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["APPROVED", "REJECTED"],
  REJECTED: ["PENDING"],
  APPROVED: [],
};

export const EXPENSE_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ["PENDING"],
  PENDING: ["APPROVED", "REJECTED"],
  REJECTED: ["PENDING"],
  APPROVED: ["PAID"],
  PAID: [],
};

export function canTransition(
  kind: DocumentKind,
  from: string,
  to: string,
): boolean {
  const map =
    kind === "QUOTE"
      ? QUOTE_TRANSITIONS
      : kind === "ORDER"
        ? ORDER_TRANSITIONS
        : EXPENSE_TRANSITIONS;
  return (map[from] ?? []).includes(to);
}

export function assertTransition(
  kind: DocumentKind,
  from: string,
  to: string,
): void {
  if (!canTransition(kind, from, to)) {
    throw new Error(`不允许的状态流转：${from} → ${to}`);
  }
}

export function deriveReceivableStatus(
  totalCents: number,
  receivedCents: number,
): "PENDING" | "PARTIAL" | "PAID" {
  if (receivedCents <= 0) return "PENDING";
  if (receivedCents >= totalCents) return "PAID";
  return "PARTIAL";
}

export function canEditQuote(status: string): boolean {
  return status === "DRAFT" || status === "REJECTED";
}

export function canDeleteQuote(status: string): boolean {
  return status === "DRAFT" || status === "REJECTED";
}

export function canDeleteOrder(status: string): boolean {
  return status === "PENDING" || status === "REJECTED";
}
