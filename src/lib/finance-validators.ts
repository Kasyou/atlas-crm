import { z } from "zod";

const amount = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "金额最多两位小数");

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "请选择日期");

export const paymentInputSchema = z.object({
  receivableId: z.string().min(1),
  amount,
  method: z.enum(["PUBLIC", "PRIVATE"]),
  paidAt: dateString,
  remark: z.string().trim().max(500, "备注最多 500 字").optional(),
});

export type PaymentInput = z.infer<typeof paymentInputSchema>;

export const invoiceInputSchema = z.object({
  orderId: z.string().min(1, "请选择订单"),
  type: z.enum(["SPECIAL", "GENERAL"]),
  amount,
  title: z.string().trim().min(1, "请输入发票抬头").max(120),
  taxNo: z.string().trim().min(1, "请输入税号").max(40),
  bank: z.string().trim().min(1, "请输入开户银行").max(80),
  bankAccount: z.string().trim().max(40).optional(),
  address: z.string().trim().max(200).optional(),
  issuedAt: dateString,
  remark: z.string().trim().max(500).optional(),
});

export type InvoiceInput = z.infer<typeof invoiceInputSchema>;
