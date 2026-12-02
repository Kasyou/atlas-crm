"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  CreditCard,
  Loader2,
  MoreHorizontal,
} from "lucide-react";
import { toast } from "sonner";

import { ApprovalDialog } from "@/components/approval-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { payExpense } from "@/server/expenses";

export function ExpenseActions({
  expense,
  canApprove,
  canPay,
}: {
  expense: { id: string; status: string };
  canApprove: boolean;
  canPay: boolean;
}) {
  const router = useRouter();
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function pay() {
    if (!window.confirm("确认这笔报销已经付款？")) return;
    startTransition(async () => {
      const result = await payExpense(expense.id);
      if (result.ok) {
        toast.success("已标记付款");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  const hasActions =
    (canApprove && expense.status === "PENDING") ||
    (canPay && expense.status === "APPROVED");

  if (!hasActions) {
    return (
      <Button asChild variant="ghost" size="sm">
        <Link href={`/finance/expenses/${expense.id}`}>
          查看
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </Button>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="报销操作">
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MoreHorizontal className="h-4 w-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel>报销操作</DropdownMenuLabel>
          <DropdownMenuItem asChild>
            <Link href={`/finance/expenses/${expense.id}`}>
              <ArrowUpRight className="h-4 w-4" />
              查看详情
            </Link>
          </DropdownMenuItem>
          {canApprove && expense.status === "PENDING" ? (
            <DropdownMenuItem onSelect={() => setApprovalOpen(true)}>
              <Check className="h-4 w-4 text-emerald-600" />
              审批报销
            </DropdownMenuItem>
          ) : null}
          {canPay && expense.status === "APPROVED" ? (
            <DropdownMenuItem onSelect={pay}>
              <CreditCard className="h-4 w-4 text-blue-600" />
              标记付款
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <ApprovalDialog
        kind="expense"
        id={expense.id}
        open={approvalOpen}
        onOpenChange={setApprovalOpen}
      />
    </>
  );
}
