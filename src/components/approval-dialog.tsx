"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { approveExpense, rejectExpense } from "@/server/expenses";
import { approveOrder, rejectOrder } from "@/server/orders";
import { approveQuote, rejectQuote } from "@/server/quotes";

export function ApprovalDialog({
  kind,
  id,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  kind: "quote" | "order" | "expense";
  id: string;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const [decision, setDecision] = useState<"approve" | "reject">("approve");
  const [comment, setComment] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  useEffect(() => {
    if (open) {
      setDecision("approve");
      setComment("");
      setError(null);
    }
  }, [open]);

  function submit() {
    if (decision === "reject" && !comment.trim()) {
      setError("驳回时必须填写原因");
      return;
    }
    setError(null);

    startTransition(async () => {
      const result =
        kind === "quote"
          ? decision === "approve"
            ? await approveQuote(id, { comment })
            : await rejectQuote(id, { comment })
          : kind === "order"
            ? decision === "approve"
              ? await approveOrder(id, { comment })
              : await rejectOrder(id, { comment })
            : decision === "approve"
              ? await approveExpense(id, { comment })
              : await rejectExpense(id, { comment });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      toast.success(decision === "approve" ? "已通过" : "已驳回");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            审批{kind === "quote" ? "报价" : kind === "order" ? "订单" : "报销"}
          </DialogTitle>
          <DialogDescription>
            审批通过后会进入下一环节；驳回时必须说明原因，便于销售修改后重新提交。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDecision("approve")}
              className={
                decision === "approve"
                  ? "flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700"
                  : "flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              }
            >
              <Check className="h-4 w-4" />
              通过
            </button>
            <button
              type="button"
              onClick={() => setDecision("reject")}
              className={
                decision === "reject"
                  ? "flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700"
                  : "flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              }
            >
              <X className="h-4 w-4" />
              驳回
            </button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="approval-comment">
              审批意见{decision === "reject" ? " *" : ""}
            </Label>
            <Textarea
              id="approval-comment"
              placeholder={
                decision === "reject"
                  ? "请说明驳回原因，例如：折扣超出权限"
                  : "可选，例如：价格与交付范围确认"
              }
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
            {error ? <p className="text-xs text-rose-600">{error}</p> : null}
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            取消
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={pending}
            variant={decision === "reject" ? "destructive" : "default"}
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : decision === "approve" ? (
              <Check className="h-4 w-4" />
            ) : (
              <X className="h-4 w-4" />
            )}
            {decision === "approve" ? "确认通过" : "确认驳回"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
