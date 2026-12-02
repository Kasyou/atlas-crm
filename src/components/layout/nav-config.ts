import type { LucideIcon } from "lucide-react";
import {
  BadgeDollarSign,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Users,
  Wallet,
} from "lucide-react";

import type { Role } from "@/lib/constants";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: Role[];
  soon?: boolean;
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

const ALL: Role[] = ["ADMIN", "SALES", "FINANCE"];

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "工作台",
    items: [
      {
        label: "总览",
        href: "/dashboard",
        icon: LayoutDashboard,
        roles: ALL,
      },
    ],
  },
  {
    label: "业务",
    items: [
      { label: "客户管理", href: "/customers", icon: Users, roles: ALL },
      { label: "跟进记录", href: "/follow-ups", icon: MessageSquare, roles: ALL },
      { label: "产品管理", href: "/products", icon: Package, roles: ALL },
      { label: "报价管理", href: "/quotes", icon: FileText, roles: ALL, soon: true },
      {
        label: "订单管理",
        href: "/orders",
        icon: ShoppingCart,
        roles: ALL,
        soon: true,
      },
    ],
  },
  {
    label: "财务",
    items: [
      {
        label: "应收管理",
        href: "/finance/receivables",
        icon: Wallet,
        roles: ["ADMIN", "FINANCE"],
        soon: true,
      },
      {
        label: "收款记录",
        href: "/finance/payments",
        icon: BadgeDollarSign,
        roles: ["ADMIN", "FINANCE"],
        soon: true,
      },
      {
        label: "开票记录",
        href: "/finance/invoices",
        icon: ReceiptText,
        roles: ["ADMIN", "FINANCE"],
        soon: true,
      },
      {
        label: "报销审批",
        href: "/finance/expenses",
        icon: ClipboardCheck,
        roles: ALL,
        soon: true,
      },
    ],
  },
  {
    label: "协同",
    items: [
      {
        label: "审批中心",
        href: "/approvals",
        icon: ClipboardCheck,
        roles: ALL,
        soon: true,
      },
    ],
  },
  {
    label: "系统",
    items: [
      {
        label: "用户与角色",
        href: "/admin/users",
        icon: Settings,
        roles: ["ADMIN"],
        soon: true,
      },
    ],
  },
];

export function navSectionsFor(role: string): NavSection[] {
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.roles.includes(role as Role)),
  })).filter((section) => section.items.length > 0);
}
