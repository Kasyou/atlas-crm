"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { canFollowUpCustomer } from "@/lib/customer-access";
import { followUpInputSchema, type FollowUpInput } from "@/lib/validators";
import { actionError, type ActionResult } from "@/server/action-result";
import { requireUser } from "@/server/require-user";

const toDate = (value: string) => new Date(`${value}T12:00:00.000Z`);

function revalidateFollowUps(customerId?: string) {
  revalidatePath("/follow-ups");
  revalidatePath("/dashboard");
  if (customerId) revalidatePath(`/customers/${customerId}`);
}

export async function createFollowUp(
  input: FollowUpInput,
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const data = followUpInputSchema.parse(input);

    const customer = await db.customer.findUnique({
      where: { id: data.customerId },
    });
    if (!customer) throw new Error("客户不存在");
    if (!canFollowUpCustomer(user.role, user.id, customer)) {
      throw new Error("没有权限给这个客户添加跟进");
    }

    const followUp = await db.followUp.create({
      data: {
        customerId: data.customerId,
        userId: user.id,
        method: data.method,
        content: data.content,
        followUpDate: toDate(data.followUpDate),
      },
    });

    await db.customer.update({
      where: { id: data.customerId },
      data: { updatedAt: new Date() },
    });

    revalidateFollowUps(data.customerId);
    return { ok: true, data: { id: followUp.id } };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function updateFollowUp(
  followUpId: string,
  input: FollowUpInput,
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const data = followUpInputSchema.parse(input);
    const followUp = await db.followUp.findUnique({
      where: { id: followUpId },
    });
    if (!followUp) throw new Error("跟进记录不存在");
    if (user.role !== "ADMIN" && followUp.userId !== user.id) {
      throw new Error("只能编辑自己创建的跟进记录");
    }

    await db.followUp.update({
      where: { id: followUpId },
      data: {
        method: data.method,
        content: data.content,
        followUpDate: toDate(data.followUpDate),
      },
    });

    revalidateFollowUps(followUp.customerId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function deleteFollowUp(followUpId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const followUp = await db.followUp.findUnique({
      where: { id: followUpId },
    });
    if (!followUp) throw new Error("跟进记录不存在");
    if (user.role !== "ADMIN" && followUp.userId !== user.id) {
      throw new Error("只能删除自己创建的跟进记录");
    }

    await db.followUp.delete({ where: { id: followUpId } });
    revalidateFollowUps(followUp.customerId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}
