type CustomerAccessShape = {
  ownerId: string | null;
  acceptedAt: Date | null;
  status: string;
};

export function canViewCustomer(
  role: string,
  userId: string,
  customer: CustomerAccessShape,
): boolean {
  if (role === "ADMIN" || role === "FINANCE") return true;
  if (role !== "SALES") return false;
  return customer.ownerId === userId || customer.ownerId === null;
}

export function canEditCustomer(
  role: string,
  userId: string,
  customer: CustomerAccessShape,
): boolean {
  if (role === "ADMIN") return true;
  if (role !== "SALES") return false;
  return customer.ownerId === userId && customer.acceptedAt !== null;
}

export function canFollowUpCustomer(
  role: string,
  userId: string,
  customer: CustomerAccessShape,
): boolean {
  return canEditCustomer(role, userId, customer);
}

export function canAcceptCustomer(
  role: string,
  userId: string,
  customer: CustomerAccessShape,
): boolean {
  return (
    role === "SALES" &&
    customer.ownerId === userId &&
    customer.acceptedAt === null
  );
}

export function canConvertCustomer(
  role: string,
  userId: string,
  customer: CustomerAccessShape,
): boolean {
  if (customer.status !== "LEAD") return false;
  if (role === "ADMIN") return true;
  if (role !== "SALES") return false;
  return customer.ownerId === userId && customer.acceptedAt !== null;
}
