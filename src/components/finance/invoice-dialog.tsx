"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Loader2, ReceiptText } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { invoiceInputSchema, type InvoiceInput } from "@/lib/finance-validators";
import { fromCents } from "@/lib/money";
import { createInvoice } from "@/server/finance";

export type InvoiceOrderOption = {
  id: string;
  orderNo: string;
  customerName: string;
  totalCents: number;
  invoicedCents: number;
  invoiceableCents: number;
};

export function InvoiceDialog({
  orders,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  orders: InvoiceOrderOption[];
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

  const firstOrder = orders[0];

  const form = useForm<InvoiceInput>({
    resolver: zodResolver(invoiceInputSchema),
    defaultValues: {
      orderId: firstOrder?.id ?? "",
      type: "SPECIAL",
      amount: firstOrder ? fromCents(firstOrder.invoiceableCents) : "",
      title: firstOrder?.customerName ?? "",
      taxNo: "",
      bank: "",
      bankAccount: "",
      address: "",
      issuedAt: format(new Date(), "yyyy-MM-dd"),
      remark: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      orderId: firstOrder?.id ?? "",
      type: "SPECIAL",
      amount: firstOrder ? fromCents(firstOrder.invoiceableCents) : "",
      title: firstOrder?.customerName ?? "",
      taxNo: "",
      bank: "",
      bankAccount: "",
      address: "",
      issuedAt: format(new Date(), "yyyy-MM-dd"),
      remark: "",
    });
    setError(null);
  }, [open, firstOrder, form]);

  function onSubmit(values: InvoiceInput) {
    setError(null);
    startTransition(async () => {
      const result = await createInvoice(values);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("开票记录已创建");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>新增开票记录</DialogTitle>
          <DialogDescription>
            选择已审核通过的订单，开票金额不能超过剩余可开票金额。
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="invoice-order">订单 *</Label>
              <NativeSelect
                id="invoice-order"
                {...form.register("orderId")}
                onChange={(event) => {
                  form.setValue("orderId", event.target.value);
                  const order = orders.find(
                    (item) => item.id === event.target.value,
                  );
                  if (order) {
                    form.setValue(
                      "amount",
                      fromCents(order.invoiceableCents),
                    );
                    form.setValue("title", order.customerName);
                  }
                }}
              >
                {orders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {order.orderNo} · {order.customerName}
                  </option>
                ))}
              </NativeSelect>
              {form.formState.errors.orderId ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.orderId.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invoice-type">发票类型</Label>
              <NativeSelect id="invoice-type" {...form.register("type")}>
                <option value="SPECIAL">专票</option>
                <option value="GENERAL">普票</option>
              </NativeSelect>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="invoice-amount">开票金额（元）*</Label>
              <Input
                id="invoice-amount"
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
              <Label htmlFor="invoice-date">开票日期 *</Label>
              <Input
                id="invoice-date"
                type="date"
                {...form.register("issuedAt")}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="invoice-title">发票抬头 *</Label>
              <Input id="invoice-title" {...form.register("title")} />
              {form.formState.errors.title ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.title.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invoice-tax">税号 *</Label>
              <Input id="invoice-tax" {...form.register("taxNo")} />
              {form.formState.errors.taxNo ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.taxNo.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="invoice-bank">开户银行 *</Label>
              <Input id="invoice-bank" {...form.register("bank")} />
              {form.formState.errors.bank ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.bank.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invoice-account">银行账号</Label>
              <Input id="invoice-account" {...form.register("bankAccount")} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="invoice-address">收件地址</Label>
            <Input id="invoice-address" {...form.register("address")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="invoice-remark">备注</Label>
            <Textarea id="invoice-remark" {...form.register("remark")} />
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
            <Button type="submit" disabled={pending || orders.length === 0}>
              {pending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ReceiptText className="h-4 w-4" />
              )}
              创建开票记录
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
