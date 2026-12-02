"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { toCents } from "@/lib/money";
import { productInputSchema, type ProductInput } from "@/lib/validators";
import { actionError, type ActionResult } from "@/server/action-result";
import { requireUser } from "@/server/require-user";

function revalidateProducts() {
  revalidatePath("/products");
  revalidatePath("/dashboard");
}

export async function createProduct(
  input: ProductInput,
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    if (user.role !== "ADMIN") throw new Error("只有系统管理员可以新增产品");

    const data = productInputSchema.parse(input);
    const product = await db.product.create({
      data: {
        sku: data.sku,
        name: data.name,
        model: data.model,
        unit: data.unit,
        defaultPriceCents: toCents(data.price),
        active: data.active ?? true,
        createdById: user.id,
      },
    });

    revalidateProducts();
    return { ok: true, data: { id: product.id } };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function updateProduct(
  productId: string,
  input: ProductInput,
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (user.role !== "ADMIN") throw new Error("只有系统管理员可以修改产品");

    const data = productInputSchema.parse(input);
    await db.product.update({
      where: { id: productId },
      data: {
        sku: data.sku,
        name: data.name,
        model: data.model,
        unit: data.unit,
        defaultPriceCents: toCents(data.price),
        active: data.active ?? true,
      },
    });

    revalidateProducts();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function toggleProduct(productId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (user.role !== "ADMIN") throw new Error("只有系统管理员可以停用产品");

    const product = await db.product.findUnique({ where: { id: productId } });
    if (!product) throw new Error("产品不存在");

    await db.product.update({
      where: { id: productId },
      data: { active: !product.active },
    });

    revalidateProducts();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}
