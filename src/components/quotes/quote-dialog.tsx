"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";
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
import { fromCents, formatCents, toCents } from "@/lib/money";
import {
  quoteInputSchema,
  type QuoteFormValues,
} from "@/lib/sales-validators";
import { createQuote, updateQuote } from "@/server/quotes";

export type QuoteCustomer = { id: string; name: string };
export type QuoteProduct = {
  id: string;
  name: string;
  unit: string;
  defaultPriceCents: number;
  active: boolean;
};

export type QuoteFormTarget = {
  id: string;
  name: string;
  customerId: string;
  remark: string | null;
  items: Array<{
    productId: string;
    unitPriceCents: number;
    quantity: number;
  }>;
};

type Props = {
  mode: "create" | "edit";
  quote?: QuoteFormTarget;
  customers: QuoteCustomer[];
  products: QuoteProduct[];
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function QuoteDialog({
  mode,
  quote,
  customers,
  products,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: Props) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const firstProduct = products[0];

  const form = useForm<QuoteFormValues>({
    resolver: zodResolver(quoteInputSchema),
    defaultValues: {
      name: quote?.name ?? "",
      customerId: quote?.customerId ?? customers[0]?.id ?? "",
      remark: quote?.remark ?? "",
      items:
        quote?.items.map((item) => ({
          productId: item.productId,
          unitPrice: fromCents(item.unitPriceCents),
          quantity: item.quantity,
        })) ??
        (firstProduct
          ? [
              {
                productId: firstProduct.id,
                unitPrice: fromCents(firstProduct.defaultPriceCents),
                quantity: 1,
              },
            ]
          : []),
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const watchedItems = form.watch("items") ?? [];

  function currentTotalCents() {
    return watchedItems.reduce((sum, item) => {
      try {
        return sum + toCents(item.unitPrice || "0") * (Number(item.quantity) || 0);
      } catch {
        return sum;
      }
    }, 0);
  }

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: quote?.name ?? "",
      customerId: quote?.customerId ?? customers[0]?.id ?? "",
      remark: quote?.remark ?? "",
      items:
        quote?.items.map((item) => ({
          productId: item.productId,
          unitPrice: fromCents(item.unitPriceCents),
          quantity: item.quantity,
        })) ??
        (firstProduct
          ? [
              {
                productId: firstProduct.id,
                unitPrice: fromCents(firstProduct.defaultPriceCents),
                quantity: 1,
              },
            ]
          : []),
    });
    setError(null);
  }, [open, quote, customers, firstProduct, form]);

  function onSubmit(values: QuoteFormValues) {
    setError(null);
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createQuote(values)
          : await updateQuote(quote!.id, values);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      toast.success(mode === "create" ? "报价已创建" : "报价已更新");
      setOpen(false);
      if (mode === "create" && result.data && "id" in result.data) {
        router.push(`/quotes/${result.data.id}`);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "新增报价" : "编辑报价"}</DialogTitle>
          <DialogDescription>
            选择客户和产品，填写单价与数量。小计和总额由服务端重新计算。
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="quote-name">报价名称 *</Label>
              <Input
                id="quote-name"
                placeholder="例如：星海科技标准版续约"
                {...form.register("name")}
              />
              {form.formState.errors.name ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quote-customer">客户 *</Label>
              <NativeSelect
                id="quote-customer"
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
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>报价明细 *</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!firstProduct) return;
                  append({
                    productId: firstProduct.id,
                    unitPrice: fromCents(firstProduct.defaultPriceCents),
                    quantity: 1,
                  });
                }}
                disabled={!firstProduct}
              >
                <Plus className="h-3.5 w-3.5" />
                添加明细
              </Button>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-slate-50 text-left text-xs text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">产品</th>
                    <th className="w-32 px-3 py-2 font-medium">单价（元）</th>
                    <th className="w-24 px-3 py-2 font-medium">数量</th>
                    <th className="w-28 px-3 py-2 text-right font-medium">小计</th>
                    <th className="w-10 px-2 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fields.map((field, index) => {
                    const item = watchedItems[index];
                    const subtotal = (() => {
                      try {
                        return (
                          toCents(item?.unitPrice || "0") *
                          (Number(item?.quantity) || 0)
                        );
                      } catch {
                        return 0;
                      }
                    })();

                    return (
                      <tr key={field.id}>
                        <td className="px-3 py-2">
                          <NativeSelect
                            {...form.register(`items.${index}.productId`)}
                            onChange={(event) => {
                              form.setValue(
                                `items.${index}.productId`,
                                event.target.value,
                              );
                              const product = products.find(
                                (item) => item.id === event.target.value,
                              );
                              if (product) {
                                form.setValue(
                                  `items.${index}.unitPrice`,
                                  fromCents(product.defaultPriceCents),
                                );
                              }
                            }}
                          >
                            {products.map((product) => (
                              <option key={product.id} value={product.id}>
                                {product.name}
                                {product.active ? "" : "（停用）"}
                              </option>
                            ))}
                          </NativeSelect>
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            inputMode="decimal"
                            {...form.register(`items.${index}.unitPrice`)}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            type="number"
                            min={1}
                            step={1}
                            {...form.register(`items.${index}.quantity`, {
                              valueAsNumber: true,
                            })}
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-medium tabular-nums text-slate-800">
                          {formatCents(subtotal)}
                        </td>
                        <td className="px-2 py-2 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-slate-400 hover:text-rose-600"
                            onClick={() => remove(index)}
                            disabled={fields.length === 1}
                            aria-label="删除明细"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {form.formState.errors.items ? (
              <p className="text-xs text-rose-600">
                {form.formState.errors.items.message ??
                  form.formState.errors.items.root?.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_240px]">
            <div className="space-y-1.5">
              <Label htmlFor="quote-remark">备注</Label>
              <Textarea
                id="quote-remark"
                placeholder="报价范围、交付说明等"
                {...form.register("remark")}
              />
            </div>
            <div className="flex flex-col justify-end rounded-lg bg-slate-50 p-4">
              <p className="text-xs text-slate-500">报价总额</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                {formatCents(currentTotalCents())}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                提交后以服务端计算为准
              </p>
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
            <Button type="submit" disabled={pending || products.length === 0}>
              {pending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mode === "create" ? (
                <Plus className="h-4 w-4" />
              ) : null}
              {mode === "create" ? "创建报价" : "保存修改"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
