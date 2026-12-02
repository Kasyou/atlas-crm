import { clsx, type ClassValue } from "clsx";
import { format } from "date-fns";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "-";
  return format(new Date(value), "yyyy-MM-dd");
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "-";
  return format(new Date(value), "yyyy-MM-dd HH:mm");
}

export function initials(name: string): string {
  return name.trim().slice(0, 1).toUpperCase();
}

export function pageTitleFromPath(pathname: string): string {
  const map: Record<string, string> = {
    "/dashboard": "工作台",
    "/customers": "客户管理",
    "/follow-ups": "跟进记录",
    "/products": "产品管理",
    "/quotes": "报价管理",
    "/orders": "订单管理",
    "/finance/receivables": "应收管理",
    "/finance/payments": "收款记录",
    "/finance/invoices": "开票记录",
    "/finance/expenses": "报销审批",
    "/approvals": "审批中心",
    "/admin/users": "用户与角色",
  };
  if (pathname.startsWith("/customers/")) return "客户详情";
  if (pathname.startsWith("/quotes/")) return "报价详情";
  if (pathname.startsWith("/orders/")) return "订单详情";
  return map[pathname] ?? "工作台";
}
