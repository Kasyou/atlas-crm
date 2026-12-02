type ExpenseAccessShape = {
  applicantId: string;
};

export function canViewExpense(
  role: string,
  userId: string,
  expense: ExpenseAccessShape,
): boolean {
  if (role === "ADMIN" || role === "FINANCE") return true;
  return role === "SALES" && expense.applicantId === userId;
}

export function canApproveExpense(role: string): boolean {
  return role === "FINANCE" || role === "ADMIN";
}
