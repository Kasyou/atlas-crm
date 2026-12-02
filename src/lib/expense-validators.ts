import { z } from "zod";

const amount = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "金额最多两位小数");

export const expenseInputSchema = z.object({
  type: z.enum(["TRAVEL", "ENTERTAINMENT", "OFFICE", "OTHER"]),
  amount,
  expenseDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "请选择发生日期"),
  description: z.string().trim().max(500, "说明最多 500 字").optional(),
  attachmentUrl: z.string().trim().max(500).optional(),
});

export type ExpenseInput = z.infer<typeof expenseInputSchema>;
