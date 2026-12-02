"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Loader2, Plus } from "lucide-react";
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
import { EXPENSE_TYPE_LABELS } from "@/lib/constants";
import { expenseInputSchema, type ExpenseInput } from "@/lib/expense-validators";
import { createExpense } from "@/server/expenses";

export function ExpenseDialog({
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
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

  const form = useForm<ExpenseInput>({
    resolver: zodResolver(expenseInputSchema),
    defaultValues: {
      type: "TRAVEL",
      amount: "",
      expenseDate: format(new Date(), "yyyy-MM-dd"),
      description: "",
      attachmentUrl: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      type: "TRAVEL",
      amount: "",
      expenseDate: format(new Date(), "yyyy-MM-dd"),
      description: "",
      attachmentUrl: "",
    });
    setError(null);
  }, [open, form]);

  function onSubmit(values: ExpenseInput) {
    setError(null);
    startTransition(async () => {
      const result = await createExpense(values);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("报销申请已提交");
      setOpen(false);
      router.push(`/finance/expenses/${result.data!.id}`);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>新增报销</DialogTitle>
          <DialogDescription>
            提交后进入财务审批；审批通过后由财务标记付款。
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="expense-type">报销类型 *</Label>
              <NativeSelect id="expense-type" {...form.register("type")}>
                {Object.entries(EXPENSE_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="expense-amount">报销金额（元）*</Label>
              <Input
                id="expense-amount"
                inputMode="decimal"
                placeholder="0.00"
                {...form.register("amount")}
              />
              {form.formState.errors.amount ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.amount.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expense-date">发生日期 *</Label>
            <Input
              id="expense-date"
              type="date"
              {...form.register("expenseDate")}
            />
            {form.formState.errors.expenseDate ? (
              <p className="text-xs text-rose-600">
                {form.formState.errors.expenseDate.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expense-description">事由说明</Label>
            <Textarea
              id="expense-description"
              placeholder="例如：上海客户拜访差旅"
              {...form.register("description")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expense-attachment">附件链接</Label>
            <Input
              id="expense-attachment"
              placeholder="可选，粘贴发票或凭证链接"
              {...form.register("attachmentUrl")}
            />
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
                <Plus className="h-4 w-4" />
              )}
              提交报销
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
