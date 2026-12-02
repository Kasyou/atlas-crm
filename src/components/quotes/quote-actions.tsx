"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  FileText,
  Loader2,
  MoreHorizontal,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { ApprovalDialog } from "@/components/approval-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  convertQuoteToOrder,
  deleteQuote,
  submitQuote,
} from "@/server/quotes";

export function QuoteActions({
  quote,
  canEdit,
  canApprove,
  canConvert,
  canDelete,
}: {
  quote: { id: string; status: string };
  canEdit: boolean;
  canApprove: boolean;
  canConvert: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function run(
    action: () => Promise<{ ok: boolean; error?: string; data?: unknown }>,
    confirmText?: string,
    onSuccess?: (data: unknown) => void,
  ) {
    if (confirmText && !window.confirm(confirmText)) return;
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error ?? "操作失败");
        return;
      }
      toast.success("操作成功");
      onSuccess?.(result.data);
      router.refresh();
    });
  }

  const hasActions = canEdit || canApprove || canConvert || canDelete;

  if (!hasActions) {
    return (
      <Button asChild variant="ghost" size="sm">
        <Link href={`/quotes/${quote.id}`}>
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
          <Button variant="ghost" size="icon" aria-label="报价操作">
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MoreHorizontal className="h-4 w-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel>报价操作</DropdownMenuLabel>
          <DropdownMenuItem asChild>
            <Link href={`/quotes/${quote.id}`}>
              <ArrowUpRight className="h-4 w-4" />
              查看详情
            </Link>
          </DropdownMenuItem>
          {canEdit ? (
            <DropdownMenuItem
              onSelect={() =>
                run(() => submitQuote(quote.id), "提交后进入财务审核，确认？")
              }
            >
              <Send className="h-4 w-4 text-blue-600" />
              提交审核
            </DropdownMenuItem>
          ) : null}
          {canApprove ? (
            <DropdownMenuItem onSelect={() => setApprovalOpen(true)}>
              <Check className="h-4 w-4 text-emerald-600" />
              审批报价
            </DropdownMenuItem>
          ) : null}
          {canConvert ? (
            <DropdownMenuItem
              onSelect={() =>
                run(
                  () => convertQuoteToOrder(quote.id),
                  "转化为订单后报价不能再修改，确认？",
                  (data) => {
                    const orderId = (data as { id?: string } | undefined)?.id;
                    if (orderId) router.push(`/orders/${orderId}`);
                  },
                )
              }
            >
              <FileText className="h-4 w-4 text-violet-600" />
              转为订单
            </DropdownMenuItem>
          ) : null}
          {canDelete ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-rose-600 focus:bg-rose-50 focus:text-rose-700"
                onSelect={() =>
                  run(
                    () => deleteQuote(quote.id),
                    "删除后无法恢复，确认删除这份报价？",
                  )
                }
              >
                <Trash2 className="h-4 w-4" />
                删除报价
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <ApprovalDialog
        kind="quote"
        id={quote.id}
        open={approvalOpen}
        onOpenChange={setApprovalOpen}
      />
    </>
  );
}
