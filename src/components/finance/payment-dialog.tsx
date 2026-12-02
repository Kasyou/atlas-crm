"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Loader2, Wallet } from "lucide-react";
import { useForm } from "react-hook-form";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { paymentInputSchema, type PaymentInput } from "@/lib/finance-validators";
import { formatCents, fromCents } from "@/lib/money";
import { recordPayment } from "@/server/finance";

export type ReceivableForPayment = {
  id: string;
  orderNo: string;
  customerName: string;
  totalCents: number;
  receivedCents: number;
  outstandingCents: number;
};

export function PaymentDialog({
  receivable,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  receivable: ReceivableForPayment;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const form = useForm<PaymentInput>({
    resolver: zodResolver(paymentInputSchema),
    defaultValues: {
      receivableId: receivable.id,
      amount: fromCents(receivable.outstandingCents),
      method: "PUBLIC",
      paidAt: format(new Date(), "yyyy-MM-dd"),
      remark: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      receivableId: receivable.id,
      amount: fromCents(receivable.outstandingCents),
      method: "PUBLIC",
      paidAt: format(new Date(), "yyyy-MM-dd"),
      remark: "",
    });
    setError(null);
  }, [open, receivable, form]);

  function onSubmit(values: PaymentInput) {
    setError(null);
    startTransition(async () => {
      const result = await recordPayment(values);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("收款已登记");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-w-[520px]">
        <DialogHeader>
          <DialogTitle>登记收款</DialogTitle>
          <DialogDescription>
            {receivable.customerName} · {receivable.orderNo}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center">
            <div>
              <p className="text-[11px] text-slate-400">应收总额</p>
              <p className="mt-0.5 text-sm font-medium tabular-nums text-slate-700">
                {formatCents(receivable.totalCents)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">已收</p>
              <p className="mt-0.5 text-sm font-medium tabular-nums text-slate-700">
                {formatCents(receivable.receivedCents)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">待收</p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums text-blue-700">
                {formatCents(receivable.outstandingCents)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="payment-amount">本次收款（元）*</Label>
              <Input
                id="payment-amount"
                inputMode="decimal"
                {...form.register("amount")}
              />
              {form.formState.errors.amount ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.amount.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="payment-method">收款方式</Label>
              <NativeSelect id="payment-method" {...form.register("method")}>
                <option value="PUBLIC">对公</option>
                <option value="PRIVATE">对私</option>
              </NativeSelect>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="payment-date">收款日期 *</Label>
              <Input
                id="payment-date"
                type="date"
                {...form.register("paidAt")}
              />
              {form.formState.errors.paidAt ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.paidAt.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="payment-remark">备注</Label>
              <Input
                id="payment-remark"
                placeholder="首付款、尾款等"
                {...form.register("remark")}
              />
            </div>
          </div>

          {error ? (
            <div className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              取消
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wallet className="h-4 w-4" />
              )}
              确认收款
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
