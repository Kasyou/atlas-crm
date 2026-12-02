"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import {
  invoiceInputSchema,
  paymentInputSchema,
  type InvoiceInput,
  type PaymentInput,
} from "@/lib/finance-validators";
import { toCents } from "@/lib/money";
import { deriveReceivableStatus } from "@/lib/status";
import { actionError, type ActionResult } from "@/server/action-result";
import { nextDocumentNumber } from "@/server/document-number";
import { requireUser } from "@/server/require-user";

const toDate = (value: string) => new Date(`${value}T12:00:00.000Z`);

function revalidateFinance(orderId?: string) {
  revalidatePath("/finance/receivables");
  revalidatePath("/finance/payments");
  revalidatePath("/finance/invoices");
  revalidatePath("/dashboard");
  if (orderId) revalidatePath(`/orders/${orderId}`);
}

export async function recordPayment(
  input: PaymentInput,
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (user.role !== "FINANCE" && user.role !== "ADMIN") {
      throw new Error("只有财务可以登记收款");
    }

    const data = paymentInputSchema.parse(input);
    const amountCents = toCents(data.amount);
    if (amountCents <= 0) throw new Error("收款金额必须大于 0");

    const result = await db.$transaction(async (tx) => {
      const receivable = await tx.receivable.findUnique({
        where: { id: data.receivableId },
        include: { order: { select: { id: true, orderNo: true } } },
      });
      if (!receivable) throw new Error("应收单不存在");

      const outstanding = receivable.totalCents - receivable.receivedCents;
      if (amountCents > outstanding) {
        throw new Error(`收款金额不能超过待收金额 ¥${(outstanding / 100).toFixed(2)}`);
      }

      const receivedCents = receivable.receivedCents + amountCents;
      const status = deriveReceivableStatus(
        receivable.totalCents,
        receivedCents,
      );

      await tx.payment.create({
        data: {
          receivableId: receivable.id,
          amountCents,
          method: data.method,
          paidAt: toDate(data.paidAt),
          operatorId: user.id,
          remark: data.remark,
        },
      });

      await tx.receivable.update({
        where: { id: receivable.id },
        data: { receivedCents, status },
      });

      return { orderId: receivable.order.id };
    });

    revalidateFinance(result.orderId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function createInvoice(
  input: InvoiceInput,
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    if (user.role !== "FINANCE" && user.role !== "ADMIN") {
      throw new Error("只有财务可以开票");
    }

    const data = invoiceInputSchema.parse(input);
    const amountCents = toCents(data.amount);
    if (amountCents <= 0) throw new Error("开票金额必须大于 0");

    const invoice = await db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: data.orderId },
        include: { invoices: { select: { amountCents: true } } },
      });
      if (!order) throw new Error("订单不存在");
      if (order.status !== "APPROVED") {
        throw new Error("只有审核通过的订单可以开票");
      }

      const invoiced = order.invoices.reduce(
        (sum, item) => sum + item.amountCents,
        0,
      );
      const invoiceable = order.totalCents - invoiced;
      if (amountCents > invoiceable) {
        throw new Error(
          `开票金额不能超过可开票金额 ¥${(invoiceable / 100).toFixed(2)}`,
        );
      }

      const invoiceNo = await nextDocumentNumber(tx, "INVOICE", "INV");
      return tx.invoice.create({
        data: {
          invoiceNo,
          orderId: order.id,
          customerId: order.customerId,
          type: data.type,
          amountCents,
          title: data.title,
          taxNo: data.taxNo,
          bank: data.bank,
          bankAccount: data.bankAccount,
          address: data.address,
          issuedAt: toDate(data.issuedAt),
          remark: data.remark,
          createdById: user.id,
        },
      });
    });

    revalidateFinance(invoice.orderId);
    return { ok: true, data: { id: invoice.id } };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}
