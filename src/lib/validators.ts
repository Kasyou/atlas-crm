import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("请输入有效邮箱"),
  password: z.string().min(6, "密码至少 6 位"),
});

export type LoginInput = z.infer<typeof loginSchema>;

const optionalText = z.string().trim().max(500, "最多 500 字").optional();

export const customerInputSchema = z.object({
  name: z.string().trim().min(1, "请输入客户名称").max(50, "客户名称最多 50 字"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{6,20}$/, "请输入有效的联系电话"),
  type: z.enum(["A", "B", "C"]),
  remark: optionalText,
  ownerId: z.string().trim().optional(),
});

export type CustomerInput = z.infer<typeof customerInputSchema>;

export const customerUpdateSchema = customerInputSchema.omit({ ownerId: true });

export const assignCustomerSchema = z.object({
  customerId: z.string().min(1),
  ownerId: z.string().min(1, "请选择销售"),
});

export const productInputSchema = z.object({
  sku: z.string().trim().min(1, "请输入产品编号").max(30, "产品编号最多 30 字"),
  name: z.string().trim().min(1, "请输入产品名称").max(80, "产品名称最多 80 字"),
  model: optionalText,
  unit: z.string().trim().min(1, "请输入单位").max(10, "单位最多 10 字"),
  price: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "价格最多两位小数"),
  active: z.boolean().optional(),
});

export type ProductInput = z.infer<typeof productInputSchema>;

export const followUpInputSchema = z.object({
  customerId: z.string().min(1, "请选择客户"),
  method: z.string().trim().min(1, "请选择跟进方式"),
  content: z.string().trim().min(1, "请输入跟进内容").max(500, "跟进内容最多 500 字"),
  followUpDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "请选择跟进日期"),
});

export type FollowUpInput = z.infer<typeof followUpInputSchema>;
