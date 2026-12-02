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
import { fromCents } from "@/lib/money";
import { productInputSchema, type ProductInput } from "@/lib/validators";
import { createProduct, updateProduct } from "@/server/products";

export type ProductFormTarget = {
  id: string;
  sku: string;
  name: string;
  model: string | null;
  unit: string;
  defaultPriceCents: number;
  active: boolean;
};

export function ProductDialog({
  mode,
  product,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  mode: "create" | "edit";
  product?: ProductFormTarget;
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

  const form = useForm<ProductInput>({
    resolver: zodResolver(productInputSchema),
    defaultValues: {
      sku: product?.sku ?? "",
      name: product?.name ?? "",
      model: product?.model ?? "",
      unit: product?.unit ?? "套",
      price: product ? fromCents(product.defaultPriceCents) : "",
      active: product?.active ?? true,
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      sku: product?.sku ?? "",
      name: product?.name ?? "",
      model: product?.model ?? "",
      unit: product?.unit ?? "套",
      price: product ? fromCents(product.defaultPriceCents) : "",
      active: product?.active ?? true,
    });
    setError(null);
  }, [open, product, form]);

  function onSubmit(values: ProductInput) {
    setError(null);
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createProduct(values)
          : await updateProduct(product!.id, values);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      toast.success(mode === "create" ? "产品已创建" : "产品已更新");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "新增产品" : "编辑产品"}</DialogTitle>
          <DialogDescription>
            产品价格用于报价和订单明细的默认单价，后续仍可在单据中调整。
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="product-sku">产品编号 *</Label>
              <Input
                id="product-sku"
                placeholder="例如：P-1001"
                {...form.register("sku")}
              />
              {form.formState.errors.sku ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.sku.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="product-name">产品名称 *</Label>
              <Input
                id="product-name"
                placeholder="例如：标准版 License"
                {...form.register("name")}
              />
              {form.formState.errors.name ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="product-model">型号</Label>
              <Input
                id="product-model"
                placeholder="Standard"
                {...form.register("model")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="product-unit">单位 *</Label>
              <Input id="product-unit" {...form.register("unit")} />
              {form.formState.errors.unit ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.unit.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="product-price">默认单价（元）*</Label>
              <Input
                id="product-price"
                inputMode="decimal"
                placeholder="12000.00"
                {...form.register("price")}
              />
              {form.formState.errors.price ? (
                <p className="text-xs text-rose-600">
                  {form.formState.errors.price.message}
                </p>
              ) : null}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              {...form.register("active")}
            />
            启用（停用后仍保留历史单据）
          </label>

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
              {mode === "create" ? "创建产品" : "保存修改"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
