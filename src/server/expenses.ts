"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { canApproveExpense } from "@/lib/expense-access";
import {
  expenseInputSchema,
  type ExpenseInput,
} from "@/lib/expense-validators";
import { toCents } from "@/lib/money";
import { assertTransition } from "@/lib/status";
import { actionError, type ActionResult } from "@/server/action-result";
import { nextDocumentNumber } from "@/server/document-number";
import { requireUser } from "@/server/require-user";

const toDate = (value: string) => new Date(`${value}T12:00:00.000Z`);

function revalidateExpenses(id?: string) {
  revalidatePath("/finance/expenses");
  revalidatePath("/approvals");
  revalidatePath("/dashboard");
  if (id) revalidatePath(`/finance/expenses/${id}`);
}

export async function createExpense(
  input: ExpenseInput,
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const data = expenseInputSchema.parse(input);
    const amountCents = toCents(data.amount);
    if (amountCents <= 0) throw new Error("报销金额必须大于 0");

    const expense = await db.$transaction(async (tx) => {
      const expenseNo = await nextDocumentNumber(tx, "EXPENSE", "E");
      const created = await tx.expense.create({
        data: {
          expenseNo,
          type: data.type,
          amountCents,
          expenseDate: toDate(data.expenseDate),
          description: data.description,
          attachmentUrl: data.attachmentUrl,
          status: "PENDING",
          applicantId: user.id,
        },
      });

      await tx.approvalEvent.create({
        data: {
          entityType: "EXPENSE",
          entityId: created.id,
          action: "SUBMIT",
          fromStatus: "DRAFT",
          toStatus: "PENDING",
          actorId: user.id,
        },
      });

      return created;
    });

    revalidateExpenses(expense.id);
    return { ok: true, data: { id: expense.id } };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function approveExpense(
  expenseId: string,
  input: { comment?: string },
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!canApproveExpense(user.role)) throw new Error("没有权限审批报销");

    const expense = await db.expense.findUnique({ where: { id: expenseId } });
    if (!expense) throw new Error("报销单不存在");
    assertTransition("EXPENSE", expense.status, "APPROVED");

    await db.$transaction([
      db.expense.update({
        where: { id: expenseId },
        data: {
          status: "APPROVED",
          approverId: user.id,
          approvedAt: new Date(),
          rejectReason: null,
        },
      }),
      db.approvalEvent.create({
        data: {
          entityType: "EXPENSE",
          entityId: expenseId,
          action: "APPROVE",
          fromStatus: expense.status,
          toStatus: "APPROVED",
          comment: input.comment,
          actorId: user.id,
        },
      }),
    ]);

    revalidateExpenses(expenseId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function rejectExpense(
  expenseId: string,
  input: { comment?: string },
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!canApproveExpense(user.role)) throw new Error("没有权限审批报销");

    const expense = await db.expense.findUnique({ where: { id: expenseId } });
    if (!expense) throw new Error("报销单不存在");
    assertTransition("EXPENSE", expense.status, "REJECTED");

    const comment = input.comment?.trim();
    if (!comment) throw new Error("驳回时必须填写原因");

    await db.$transaction([
      db.expense.update({
        where: { id: expenseId },
        data: {
          status: "REJECTED",
          approverId: user.id,
          approvedAt: new Date(),
          rejectReason: comment,
        },
      }),
      db.approvalEvent.create({
        data: {
          entityType: "EXPENSE",
          entityId: expenseId,
          action: "REJECT",
          fromStatus: expense.status,
          toStatus: "REJECTED",
          comment,
          actorId: user.id,
        },
      }),
    ]);

    revalidateExpenses(expenseId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function payExpense(expenseId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!canApproveExpense(user.role)) throw new Error("没有权限操作报销付款");

    const expense = await db.expense.findUnique({ where: { id: expenseId } });
    if (!expense) throw new Error("报销单不存在");
    assertTransition("EXPENSE", expense.status, "PAID");

    await db.$transaction([
      db.expense.update({
        where: { id: expenseId },
        data: { status: "PAID", paidAt: new Date() },
      }),
      db.approvalEvent.create({
        data: {
          entityType: "EXPENSE",
          entityId: expenseId,
          action: "PAY",
          fromStatus: expense.status,
          toStatus: "PAID",
          actorId: user.id,
        },
      }),
    ]);

    revalidateExpenses(expenseId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}
