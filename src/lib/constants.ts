export const APP_NAME = "Atlas CRM";
export const APP_TAGLINE = "客户、销售与回款，一体化管理";

export const ROLES = {
  ADMIN: "ADMIN",
  SALES: "SALES",
  FINANCE: "FINANCE",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "系统管理员",
  SALES: "销售",
  FINANCE: "财务",
};

export const CUSTOMER_TYPE_LABELS: Record<string, string> = {
  A: "A 类",
  B: "B 类",
  C: "C 类",
};

export const CUSTOMER_STATUS_LABELS: Record<string, string> = {
  LEAD: "潜在客户",
  ACTIVE: "正式客户",
  INACTIVE: "已停用",
};

export const QUOTE_STATUS_LABELS: Record<string, string> = {
  DRAFT: "草稿",
  PENDING: "待审核",
  APPROVED: "已通过",
  REJECTED: "已驳回",
  CONVERTED: "已转订单",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "待审核",
  APPROVED: "已通过",
  REJECTED: "已驳回",
};

export const RECEIVABLE_STATUS_LABELS: Record<string, string> = {
  PENDING: "待收款",
  PARTIAL: "部分收款",
  PAID: "完成收款",
};

export const EXPENSE_TYPE_LABELS: Record<string, string> = {
  TRAVEL: "差旅",
  ENTERTAINMENT: "招待",
  OFFICE: "办公",
  OTHER: "其他",
};

export const EXPENSE_STATUS_LABELS: Record<string, string> = {
  DRAFT: "草稿",
  PENDING: "待审批",
  APPROVED: "已通过",
  REJECTED: "已驳回",
  PAID: "已付款",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  PUBLIC: "对公",
  PRIVATE: "对私",
};

export const INVOICE_TYPE_LABELS: Record<string, string> = {
  SPECIAL: "专票",
  GENERAL: "普票",
};

export const FOLLOW_UP_METHODS = ["电话", "微信", "邮箱", "拜访", "其他"] as const;

export const DEMO_ACCOUNTS = [
  {
    role: ROLES.ADMIN,
    label: "系统管理员",
    email: "admin@atlas.local",
    password: "Admin123!",
    description: "全部菜单、用户与分配权限",
  },
  {
    role: ROLES.SALES,
    label: "销售",
    email: "sales@atlas.local",
    password: "Sales123!",
    description: "客户、跟进、报价与订单",
  },
  {
    role: ROLES.FINANCE,
    label: "财务",
    email: "finance@atlas.local",
    password: "Finance123!",
    description: "审核、应收、收款与开票",
  },
] as const;
