"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/finance/receivables", label: "应收" },
  { href: "/finance/payments", label: "收款记录" },
  { href: "/finance/invoices", label: "开票记录" },
  { href: "/finance/expenses", label: "报销审批" },
];

export function FinanceNav() {
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-slate-200">
      {ITEMS.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
