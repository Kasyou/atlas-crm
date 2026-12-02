type QuoteAccessShape = {
  ownerId: string;
  status: string;
};

type OrderAccessShape = {
  ownerId: string;
  status: string;
};

export function canViewQuote(
  role: string,
  userId: string,
  quote: QuoteAccessShape,
): boolean {
  if (role === "ADMIN" || role === "FINANCE") return true;
  return role === "SALES" && quote.ownerId === userId;
}

export function canEditQuote(
  role: string,
  userId: string,
  quote: QuoteAccessShape,
): boolean {
  if (quote.status !== "DRAFT" && quote.status !== "REJECTED") return false;
  if (role === "ADMIN") return true;
  return role === "SALES" && quote.ownerId === userId;
}

export function canApproveQuote(role: string): boolean {
  return role === "FINANCE" || role === "ADMIN";
}

export function canConvertQuote(
  role: string,
  userId: string,
  quote: QuoteAccessShape,
): boolean {
  if (quote.status !== "APPROVED") return false;
  if (role === "ADMIN") return true;
  return role === "SALES" && quote.ownerId === userId;
}

export function canDeleteQuote(
  role: string,
  userId: string,
  quote: QuoteAccessShape,
): boolean {
  if (quote.status !== "DRAFT" && quote.status !== "REJECTED") return false;
  return role === "ADMIN" || (role === "SALES" && quote.ownerId === userId);
}

export function canViewOrder(
  role: string,
  userId: string,
  order: OrderAccessShape,
): boolean {
  if (role === "ADMIN" || role === "FINANCE") return true;
  return role === "SALES" && order.ownerId === userId;
}

export function canApproveOrder(role: string): boolean {
  return role === "FINANCE" || role === "ADMIN";
}
