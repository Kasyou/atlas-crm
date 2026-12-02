"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { canApproveOrder } from "@/lib/sales-access";
import { approvalInputSchema } from "@/lib/sales-validators";
import { assertTransition } from "@/lib/status";
import { actionError, type ActionResult } from "@/server/action-result";
import { requireUser } from "@/server/require-user";

function revalidateOrder(id?: string) {
  revalidatePath("/orders");
  revalidatePath("/quotes");
  revalidatePath("/dashboard");
  revalidatePath("/finance/receivables");
  if (id) revalidatePath(`/orders/${id}`);
}

export async function approveOrder(
  orderId: string,
  input: { comment?: string },
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!canApproveOrder(user.role)) throw new Error("没有权限审批订单");

    const order = await db.order.findUnique({ where: { id: orderId } });
    if (!order) throw new Error("订单不存在");
    assertTransition("ORDER", order.status, "APPROVED");

    const data = approvalInputSchema.parse(input);
    await db.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: "APPROVED",
          decidedAt: new Date(),
          decidedById: user.id,
          rejectReason: null,
        },
      });

      await tx.receivable.upsert({
        where: { orderId },
        update: {},
        create: {
          orderId,
          customerId: order.customerId,
          status: "PENDING",
          totalCents: order.totalCents,
          receivedCents: 0,
        },
      });

      await tx.approvalEvent.create({
        data: {
          entityType: "ORDER",
          entityId: orderId,
          action: "APPROVE",
          fromStatus: order.status,
          toStatus: "APPROVED",
          comment: data.comment,
          actorId: user.id,
        },
      });
    });

    revalidateOrder(orderId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function rejectOrder(
  orderId: string,
  input: { comment?: string },
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!canApproveOrder(user.role)) throw new Error("没有权限审批订单");

    const order = await db.order.findUnique({ where: { id: orderId } });
    if (!order) throw new Error("订单不存在");
    assertTransition("ORDER", order.status, "REJECTED");

    const data = approvalInputSchema.parse(input);
    const comment = data.comment?.trim();
    if (!comment) throw new Error("驳回时必须填写原因");

    await db.$transaction([
      db.order.update({
        where: { id: orderId },
        data: {
          status: "REJECTED",
          decidedAt: new Date(),
          decidedById: user.id,
          rejectReason: comment,
        },
      }),
      db.approvalEvent.create({
        data: {
          entityType: "ORDER",
          entityId: orderId,
          action: "REJECT",
          fromStatus: order.status,
          toStatus: "REJECTED",
          comment,
          actorId: user.id,
        },
      }),
    ]);

    revalidateOrder(orderId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}
