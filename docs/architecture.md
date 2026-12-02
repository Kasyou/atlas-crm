# 架构说明

## 一句话

Atlas CRM 是一个 Next.js 全栈单体应用：App Router 负责页面与 Server Actions，Prisma 负责数据访问，Auth.js 负责三角色 JWT 会话。

## 技术栈

- Next.js 15 App Router + TypeScript
- Tailwind CSS v4 + Radix UI + Lucide
- React Hook Form + Zod
- Prisma 6 + SQLite（本地）/ PostgreSQL（生产）
- Auth.js v5（Credentials + JWT）
- Recharts（工作台图表）
- Vitest（单元测试）+ Playwright（E2E）

## 请求流

```text
Browser
  → App Router page (Server Component)
  → auth() 读取 JWT 会话
  → Prisma 查询（按角色 / 负责人过滤）
  → RSC 渲染页面

表单提交
  → Client Component
  → Server Action ("use server")
  → auth() + 角色 / 归属校验
  → Zod 校验
  → Prisma transaction（金额、状态、单号、审计）
  → revalidatePath
  → 客户端 refresh
```

## 权限模型

| 角色 | 数据范围 | 主要动作 |
| --- | --- | --- |
| 系统管理员 | 全部 | 用户、产品、客户分配、全部审批、看板 |
| 销售 | 自己负责的客户 / 报价 / 订单 / 报销 | 跟进、报价、提交、转订单、报销 |
| 财务 | 全部财务数据 | 报价/订单/报销审批、应收、收款、开票 |

权限不是只藏按钮：

- 页面在 Server Component 里做角色与归属判断。
- Server Action 再校验一次，直接调用接口也无法越权。
- 列表的“我的 / 待接收 / 待分配 / 待审”通过服务端 `where` 条件实现。
- 财务页面直接访问会对销售返回 404。

## 数据模型

```mermaid
erDiagram
  User ||--o{ Customer : owns
  User ||--o{ FollowUp : writes
  User ||--o{ Quote : owns
  User ||--o{ Order : owns
  User ||--o{ Expense : applies
  User ||--o{ Payment : operates

  Customer ||--o{ FollowUp : has
  Customer ||--o{ Quote : has
  Customer ||--o{ Order : has

  Quote ||--o{ QuoteItem : contains
  Quote ||--o| Order : converts_to
  Order ||--o{ OrderItem : contains
  Order ||--o| Receivable : generates
  Order ||--o{ Invoice : has

  Receivable ||--o{ Payment : receives
  Expense ||--o{ ApprovalEvent : logs
```

核心表：

- `User`、`Product`、`Customer`、`FollowUp`
- `Quote` / `QuoteItem`、`Order` / `OrderItem`
- `Receivable`、`Payment`、`Invoice`
- `Expense`、`ApprovalEvent`、`DocumentSequence`

## 金额与状态

- 金额全部用整数“分”存储（`xxxCents`），服务端计算小计和总额。
- 明细小计 = 单价 × 数量；主表总额 = 明细汇总。
- 收款金额不得超过待收；开票累计不得超过订单总额。
- 状态流转集中在 `src/lib/status.ts`，非法流转直接抛错。
- 报价转订单、订单审批生成应收、收款更新应收状态，均在 Prisma transaction 内完成。
- 单号由 `DocumentSequence` 按月份递增：`Q-YYYYMM-0001`、`O-...`、`E-...`、`INV-...`。
- 审批动作写入 `ApprovalEvent`，保留操作人、时间、意见。

## 关键目录

```text
src/app/(app)/        登录后的页面
src/components/       布局、表格、表单、图表、UI 基础组件
src/lib/              金额、状态、权限、校验、常量
src/server/           Server Actions（客户、报价、订单、财务、报销）
prisma/               schema 与 seed
tests/                单元测试与 Playwright E2E
```

## 设计取舍

- **不做低代码**：本项目只复刻 CRM 业务，不做动态表单 / 流程设计器。
- **字符串状态**：为了 SQLite 与 PostgreSQL 都能跑，没用原生 enum；用 Zod + 守卫保证合法值。
- **固定审批流**：报价、订单、报销三条流是业务固定的，用状态机实现，比通用 BPM 引擎更可控。
- **服务端计算**：客户端展示总额，但提交后以服务端重新计算的结果为准。
- **单仓库全栈**：减少部署与联调成本，适合作品集展示。

## 已知限制

- 附件目前是链接字段，没有接对象存储。
- 没有消息通知、Excel 导入导出、打印模板。
- 审批流是固定节点，不支持管理员可视化编排。
- 本地 SQLite 不能直接部署到 Vercel，生产需按 `DEPLOY.md` 切 PostgreSQL。
