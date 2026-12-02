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
import { FOLLOW_UP_METHODS } from "@/lib/constants";
import { followUpInputSchema, type FollowUpInput } from "@/lib/validators";
import { createFollowUp, updateFollowUp } from "@/server/follow-ups";

export type FollowUpCustomer = { id: string; name: string };

export type FollowUpTarget = {
  id: string;
  customerId: string;
  method: string;
  content: string;
  followUpDate: Date | string;
};

export function FollowUpDialog({
  mode,
  customers,
  defaultCustomerId,
  followUp,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  mode: "create" | "edit";
  customers: FollowUpCustomer[];
  defaultCustomerId?: string;
  followUp?: FollowUpTarget;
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

  const form = useForm<FollowUpInput>({
    resolver: zodResolver(followUpInputSchema),
    defaultValues: {
      customerId: followUp?.customerId ?? defaultCustomerId ?? "",
      method: followUp?.method ?? "电话",
      content: followUp?.content ?? "",
      followUpDate: format(
        new Date(followUp?.followUpDate ?? new Date()),
        "yyyy-MM-dd",
      ),
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      customerId: followUp?.customerId ?? defaultCustomerId ?? "",
      method: followUp?.method ?? "电话",
      content: followUp?.content ?? "",
      followUpDate: format(
        new Date(followUp?.followUpDate ?? new Date()),
        "yyyy-MM-dd",
      ),
    });
    setError(null);
  }, [open, followUp, defaultCustomerId, form]);

  function onSubmit(values: FollowUpInput) {
    setError(null);
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createFollowUp(values)
          : await updateFollowUp(followUp!.id, values);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      toast.success(mode === "create" ? "跟进记录已添加" : "跟进记录已更新");
      setOpen(false);
      router.refresh();
    });
  }

  const fixedCustomer = defaultCustomerId ?? followUp?.customerId;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "新增跟进记录" : "编辑跟进记录"}
          </DialogTitle>
          <DialogDescription>
            记录沟通方式、内容和日期，方便下次跟进时快速回顾。
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          {!fixedCustomer ? (
            <div className="space-y-1.5">
              <Label htmlFor="follow-customer">客户 *</Label>
              <NativeSelect
                id="follow-customer"
                {...form.register("customerId")}
              >
                <option value="">请选择客户</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </NativeSelect>
              {form.formState.errors.customerId ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.customerId.message}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
              客户：
              {customers.find((customer) => customer.id === fixedCustomer)
                ?.name ?? "当前客户"}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="follow-method">跟进方式 *</Label>
              <NativeSelect id="follow-method" {...form.register("method")}>
                {FOLLOW_UP_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="follow-date">跟进日期 *</Label>
              <Input
                id="follow-date"
                type="date"
                {...form.register("followUpDate")}
              />
              {form.formState.errors.followUpDate ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.followUpDate.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="follow-content">跟进内容 *</Label>
            <Textarea
              id="follow-content"
              placeholder="客户反馈、下一步计划、关键人态度等"
              className="min-h-[120px]"
              {...form.register("content")}
            />
            {form.formState.errors.content ? (
              <p className="text-xs text-rose-600">
                {form.formState.errors.content.message}
              </p>
            ) : null}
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
              ) : mode === "create" ? (
                <Plus className="h-4 w-4" />
              ) : null}
              {mode === "create" ? "添加跟进" : "保存修改"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
