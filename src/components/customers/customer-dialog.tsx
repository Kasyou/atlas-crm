"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { CUSTOMER_TYPE_LABELS } from "@/lib/constants";
import { customerInputSchema, type CustomerInput } from "@/lib/validators";
import { createCustomer, updateCustomer } from "@/server/customers";

export type SalesUser = { id: string; name: string };

export type CustomerFormTarget = {
  id: string;
  name: string;
  phone: string;
  type: string;
  remark: string | null;
  ownerId?: string | null;
};

export function CustomerDialog({
  mode,
  customer,
  salesUsers = [],
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  mode: "create" | "edit";
  customer?: CustomerFormTarget;
  salesUsers?: SalesUser[];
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

  const form = useForm<CustomerInput>({
    resolver: zodResolver(customerInputSchema),
    defaultValues: {
      name: customer?.name ?? "",
      phone: customer?.phone ?? "",
      type: (customer?.type as "A" | "B" | "C") ?? "B",
      remark: customer?.remark ?? "",
      ownerId: customer?.ownerId ?? "",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: customer?.name ?? "",
      phone: customer?.phone ?? "",
      type: (customer?.type as "A" | "B" | "C") ?? "B",
      remark: customer?.remark ?? "",
      ownerId: customer?.ownerId ?? "",
    });
    setError(null);
  }, [open, customer, form]);

  function onSubmit(values: CustomerInput) {
    setError(null);
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createCustomer(values)
          : await updateCustomer(customer!.id, {
              name: values.name,
              phone: values.phone,
              type: values.type,
              remark: values.remark,
            });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      toast.success(mode === "create" ? "客户已创建" : "客户已更新");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "新增客户" : "编辑客户"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "销售创建的客户默认归自己；管理员可以选择负责人。"
              : "修改客户的基础资料，负责人变更请使用“分配”。"}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="customer-name">客户名称 *</Label>
              <Input
                id="customer-name"
                placeholder="例如：星海科技"
                {...form.register("name")}
              />
              {form.formState.errors.name ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="customer-phone">联系电话 *</Label>
              <Input
                id="customer-phone"
                placeholder="手机号或座机"
                {...form.register("phone")}
              />
              {form.formState.errors.phone ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.phone.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="customer-type">客户类型</Label>
              <NativeSelect id="customer-type" {...form.register("type")}>
                {Object.entries(CUSTOMER_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            </div>

            {mode === "create" && salesUsers.length > 0 ? (
              <div className="space-y-1.5">
                <Label htmlFor="customer-owner">负责人</Label>
                <NativeSelect id="customer-owner" {...form.register("ownerId")}>
                  <option value="">暂不分配</option>
                  {salesUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </NativeSelect>
                <p className="text-[11px] text-slate-400">
                  指定后客户会进入销售的“待接收”列表。
                </p>
              </div>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="customer-remark">备注</Label>
            <Textarea
              id="customer-remark"
              placeholder="客户背景、预算、偏好等"
              {...form.register("remark")}
            />
            {form.formState.errors.remark ? (
              <p className="text-xs text-rose-600">
                {form.formState.errors.remark.message}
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
              {mode === "create" ? "创建客户" : "保存修改"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
