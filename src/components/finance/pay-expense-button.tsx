"use client";

import { CreditCard } from "lucide-react";

import { ActionButton } from "@/components/action-button";
import { payExpense } from "@/server/expenses";

export function PayExpenseButton({ expenseId }: { expenseId: string }) {
  return (
    <ActionButton
      action={() => payExpense(expenseId)}
      label="标记付款"
      confirmText="确认这笔报销已经付款？"
      icon={<CreditCard className="h-4 w-4" />}
    />
  );
}
