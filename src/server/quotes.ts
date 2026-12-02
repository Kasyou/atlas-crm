"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { calcSubtotalCents, toCents } from "@/lib/money";
import {
  canApproveQuote,
  canConvertQuote,
  canDeleteQuote,
  canEditQuote,
} from "@/lib/sales-access";
import {
  approvalInputSchema,
  quoteInputSchema,
  type QuoteFormValues,
  type QuoteItemInput,
} from "@/lib/sales-validators";
import { assertTransition } from "@/lib/status";
import { actionError, type ActionResult } from "@/server/action-result";
import { nextDocumentNumber } from "@/server/document-number";
import { requireUser } from "@/server/require-user";

function revalidateQuote(id?: string) {
  revalidatePath("/quotes");
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  if (id) revalidatePath(`/quotes/${id}`);
}

async function getAccessibleCustomer(
  tx: Prisma.TransactionClient,
  customerId: string,
  user: { id: string; role: string },
) {
  const customer = await tx.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new Error("客户不存在");
  if (
    user.role === "SALES" &&
    (customer.ownerId !== user.id || customer.acceptedAt === null)
  ) {
    throw new Error("只能给自己负责的客户创建报价");
  }
  return customer;
}

async function buildLines(
  tx: Prisma.TransactionClient,
  items: QuoteItemInput[],
) {
  const productIds = [...new Set(items.map((item) => item.productId))];
  const products = await tx.product.findMany({
    where: { id: { in: productIds } },
  });
  const productMap = new Map(products.map((product) => [product.id, product]));

  return items.map((item) => {
    const product = productMap.get(item.productId);
    if (!product) throw new Error("报价明细中有产品不存在");
    const unitPriceCents = toCents(item.unitPrice);
    const subtotalCents = calcSubtotalCents(unitPriceCents, item.quantity);
    return {
      productId: item.productId,
      unitPriceCents,
      quantity: item.quantity,
      subtotalCents,
    };
  });
}

export async function createQuote(
  input: QuoteFormValues,
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    if (user.role === "FINANCE") throw new Error("财务不能创建报价");

    const data = quoteInputSchema.parse(input);
    const quote = await db.$transaction(async (tx) => {
      const customer = await getAccessibleCustomer(tx, data.customerId, user);
      const lines = await buildLines(tx, data.items);
      const quoteNo = await nextDocumentNumber(tx, "QUOTE", "Q");
      const totalCents = lines.reduce((sum, line) => sum + line.subtotalCents, 0);
      const ownerId =
        user.role === "ADMIN" && customer.ownerId ? customer.ownerId : user.id;

      return tx.quote.create({
        data: {
          quoteNo,
          name: data.name,
          customerId: data.customerId,
          ownerId,
          status: "DRAFT",
          totalCents,
          remark: data.remark,
          items: { create: lines },
        },
      });
    });

    revalidateQuote(quote.id);
    return { ok: true, data: { id: quote.id } };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function updateQuote(
  quoteId: string,
  input: QuoteFormValues,
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const quote = await db.quote.findUnique({ where: { id: quoteId } });
    if (!quote) throw new Error("报价不存在");
    if (!canEditQuote(user.role, user.id, quote)) {
      throw new Error("当前报价不可编辑");
    }

    const data = quoteInputSchema.parse(input);
    await db.$transaction(async (tx) => {
      await getAccessibleCustomer(tx, data.customerId, user);
      const lines = await buildLines(tx, data.items);
      const totalCents = lines.reduce((sum, line) => sum + line.subtotalCents, 0);

      await tx.quoteItem.deleteMany({ where: { quoteId } });
      await tx.quote.update({
        where: { id: quoteId },
        data: {
          name: data.name,
          customerId: data.customerId,
          remark: data.remark,
          totalCents,
          items: { create: lines },
        },
      });
    });

    revalidateQuote(quoteId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function submitQuote(quoteId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const quote = await db.quote.findUnique({ where: { id: quoteId } });
    if (!quote) throw new Error("报价不存在");
    if (!canEditQuote(user.role, user.id, quote)) {
      throw new Error("当前报价不可提交");
    }
    assertTransition("QUOTE", quote.status, "PENDING");

    await db.$transaction([
      db.quote.update({
        where: { id: quoteId },
        data: {
          status: "PENDING",
          submittedAt: new Date(),
          decidedAt: null,
          decidedById: null,
          rejectReason: null,
        },
      }),
      db.approvalEvent.create({
        data: {
          entityType: "QUOTE",
          entityId: quoteId,
          action: "SUBMIT",
          fromStatus: quote.status,
          toStatus: "PENDING",
          actorId: user.id,
        },
      }),
    ]);

    revalidateQuote(quoteId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function approveQuote(
  quoteId: string,
  input: { comment?: string },
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!canApproveQuote(user.role)) throw new Error("没有权限审批报价");
    const quote = await db.quote.findUnique({ where: { id: quoteId } });
    if (!quote) throw new Error("报价不存在");
    assertTransition("QUOTE", quote.status, "APPROVED");

    const data = approvalInputSchema.parse(input);
    await db.$transaction([
      db.quote.update({
        where: { id: quoteId },
        data: {
          status: "APPROVED",
          decidedAt: new Date(),
          decidedById: user.id,
          rejectReason: null,
        },
      }),
      db.approvalEvent.create({
        data: {
          entityType: "QUOTE",
          entityId: quoteId,
          action: "APPROVE",
          fromStatus: quote.status,
          toStatus: "APPROVED",
          comment: data.comment,
          actorId: user.id,
        },
      }),
    ]);

    revalidateQuote(quoteId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function rejectQuote(
  quoteId: string,
  input: { comment?: string },
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!canApproveQuote(user.role)) throw new Error("没有权限审批报价");
    const quote = await db.quote.findUnique({ where: { id: quoteId } });
    if (!quote) throw new Error("报价不存在");
    assertTransition("QUOTE", quote.status, "REJECTED");

    const data = approvalInputSchema.parse(input);
    const comment = data.comment?.trim();
    if (!comment) throw new Error("驳回时必须填写原因");

    await db.$transaction([
      db.quote.update({
        where: { id: quoteId },
        data: {
          status: "REJECTED",
          decidedAt: new Date(),
          decidedById: user.id,
          rejectReason: comment,
        },
      }),
      db.approvalEvent.create({
        data: {
          entityType: "QUOTE",
          entityId: quoteId,
          action: "REJECT",
          fromStatus: quote.status,
          toStatus: "REJECTED",
          comment,
          actorId: user.id,
        },
      }),
    ]);

    revalidateQuote(quoteId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function convertQuoteToOrder(
  quoteId: string,
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const quote = await db.quote.findUnique({
      where: { id: quoteId },
      include: { items: true, order: true },
    });
    if (!quote) throw new Error("报价不存在");
    if (!canConvertQuote(user.role, user.id, quote)) {
      throw new Error("只有已通过的报价才能转订单");
    }
    if (quote.order) throw new Error("这份报价已经生成过订单");

    const order = await db.$transaction(async (tx) => {
      const orderNo = await nextDocumentNumber(tx, "ORDER", "O");
      const created = await tx.order.create({
        data: {
          orderNo,
          name: quote.name,
          quoteId: quote.id,
          customerId: quote.customerId,
          ownerId: quote.ownerId,
          status: "PENDING",
          totalCents: quote.totalCents,
          remark: quote.remark,
          submittedAt: new Date(),
          items: {
            create: quote.items.map((item) => ({
              productId: item.productId,
              unitPriceCents: item.unitPriceCents,
              quantity: item.quantity,
              subtotalCents: item.subtotalCents,
              remark: item.remark,
            })),
          },
        },
      });

      await tx.quote.update({
        where: { id: quoteId },
        data: { status: "CONVERTED" },
      });
      await tx.approvalEvent.create({
        data: {
          entityType: "QUOTE",
          entityId: quoteId,
          action: "CONVERT",
          fromStatus: "APPROVED",
          toStatus: "CONVERTED",
          comment: `转订单 ${orderNo}`,
          actorId: user.id,
        },
      });

      return created;
    });

    revalidateQuote(quoteId);
    revalidatePath(`/orders/${order.id}`);
    return { ok: true, data: { id: order.id } };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function deleteQuote(quoteId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const quote = await db.quote.findUnique({ where: { id: quoteId } });
    if (!quote) throw new Error("报价不存在");
    if (!canDeleteQuote(user.role, user.id, quote)) {
      throw new Error("当前报价不可删除");
    }

    await db.$transaction([
      db.approvalEvent.deleteMany({
        where: { entityType: "QUOTE", entityId: quoteId },
      }),
      db.quote.delete({ where: { id: quoteId } }),
    ]);

    revalidateQuote(quoteId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}
