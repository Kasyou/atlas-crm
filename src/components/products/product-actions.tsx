"use client";

import { useState } from "react";
import { Pencil, Power } from "lucide-react";

import { ActionButton } from "@/components/action-button";
import { Button } from "@/components/ui/button";
import {
  ProductDialog,
  type ProductFormTarget,
} from "@/components/products/product-dialog";
import { toggleProduct } from "@/server/products";

export function ProductActions({ product }: { product: ProductFormTarget }) {
  const [editOpen, setEditOpen] = useState(false);

  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setEditOpen(true)}
      >
        <Pencil className="h-3.5 w-3.5" />
        编辑
      </Button>
      <ActionButton
        action={() => toggleProduct(product.id)}
        label={product.active ? "停用" : "启用"}
        confirmText={
          product.active
            ? "停用后产品仍保留历史单据，确认停用？"
            : "确认启用这个产品？"
        }
        variant="ghost"
        icon={<Power className="h-3.5 w-3.5" />}
      />
      <ProductDialog
        mode="edit"
        product={product}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
    </div>
  );
}
