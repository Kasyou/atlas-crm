import type { Role } from "@/lib/constants";

export function isAdmin(role: string): boolean {
  return role === "ADMIN";
}

export function isSales(role: string): boolean {
  return role === "SALES";
}

export function isFinance(role: string): boolean {
  return role === "FINANCE";
}

export function canManageUsers(role: string): boolean {
  return isAdmin(role);
}

export function canManageProducts(role: string): boolean {
  return isAdmin(role);
}

export function canAssignCustomers(role: string): boolean {
  return isAdmin(role);
}

export function canApprove(role: string): boolean {
  return isFinance(role) || isAdmin(role);
}

export function canViewAllCustomers(role: string): boolean {
  return isAdmin(role) || isFinance(role);
}

export function canViewAllQuotes(role: string): boolean {
  return isAdmin(role) || isFinance(role);
}

export function canViewAllOrders(role: string): boolean {
  return isAdmin(role) || isFinance(role);
}

export function canViewFinance(role: string): boolean {
  return isFinance(role) || isAdmin(role);
}

export function canCreateQuote(role: string): boolean {
  return isSales(role) || isAdmin(role);
}

export function canCreateExpense(role: string): boolean {
  return isSales(role) || isAdmin(role);
}

export type CustomerScope = "all" | "mine" | "unassigned";

export function customerScopeFor(role: string, view: CustomerScope): CustomerScope {
  if (view === "unassigned") return "unassigned";
  if (canViewAllCustomers(role)) return "all";
  return "mine";
}

export function assertRole(role: string, allowed: readonly Role[]): void {
  if (!allowed.includes(role as Role)) {
    throw new Error("没有权限执行此操作");
  }
}
