import { z } from "zod";

export const quoteItemInputSchema = z.object({
  productId: z.string().min(1, "请选择产品"),
  unitPrice: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "单价最多两位小数"),
  quantity: z.number().int().min(1, "数量至少为 1").max(9999),
});

export const quoteInputSchema = z.object({
  name: z.string().trim().min(1, "请输入报价名称").max(80, "报价名称最多 80 字"),
  customerId: z.string().min(1, "请选择客户"),
  remark: z.string().trim().max(500, "备注最多 500 字").optional(),
  items: z.array(quoteItemInputSchema).min(1, "至少添加一条报价明细"),
});

export type QuoteInput = z.infer<typeof quoteInputSchema>;
export type QuoteFormValues = z.input<typeof quoteInputSchema>;
export type QuoteItemInput = z.infer<typeof quoteItemInputSchema>;

export const approvalInputSchema = z.object({
  comment: z.string().trim().max(500, "审批意见最多 500 字").optional(),
});

export type ApprovalInput = z.infer<typeof approvalInputSchema>;
