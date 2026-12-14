# Atlas CRM

一套面向销售与财务团队的 CRM 作品集项目：客户、跟进、报价、订单、应收、收款、开票和报销审批，跑通从线索到回款的完整闭环。

> 个人项目，非商用。功能参考一套低代码 CRM 的实施过程，但本仓库是独立的 Next.js 全栈应用，不包含低代码搭建器。

**在线演示：<https://atlas-crm-kasyou.netlify.app>**  
演示账号见下方 [演示账号](#演示账号)，登录页支持一键登录。

**项目汇报：** [PPTX](docs/presentation/Atlas-CRM-项目汇报.pptx) · [PDF](docs/presentation/Atlas-CRM-项目汇报.pdf)  
16 页，覆盖设计思路、功能思维导图、业务状态机与两张协作泳道图。

## 界面预览

![工作台](docs/screenshots/02-dashboard.png)

| 报价详情 | 应收管理 |
| --- | --- |
| ![报价详情](docs/screenshots/06-quote-detail.png) | ![应收管理](docs/screenshots/09-receivables.png) |

更多截图在 [`docs/screenshots`](docs/screenshots)。

## 文档

- [架构说明](docs/architecture.md)
- [测试方案](docs/test-plan.md)
- [演示脚本](docs/demo-script.md)
- [面试问答](docs/interview-qa.md)
- [部署到 Netlify + Neon](DEPLOY.md)
- [项目汇报 PPT](docs/presentation/Atlas-CRM-项目汇报.pptx) · [PDF 预览](docs/presentation/Atlas-CRM-项目汇报.pdf)

## 当前进度

**Phase 1 · 基础框架（已完成）**

- Next.js 15 App Router + TypeScript + Tailwind CSS
- Prisma 数据模型（13 张业务表 + 单号序列表）
- Auth.js Credentials 登录，三角色 JWT 会话
- 应用外壳：深色侧边栏、顶栏、移动端抽屉、角色化菜单
- 工作台：KPI、最近报价、最近订单、待处理单据
- 种子数据：3 个演示账号、8 个产品、12 个客户、7 份报价、8 个订单、6 条应收、6 笔报销
- 单元测试：金额、状态流转、权限

**Phase 2 · 客户与基础数据（已完成）**

- 产品管理：列表、搜索、状态筛选、新增、编辑、启停（管理员）
- 客户管理：全部 / 我的 / 待接收 / 待分配视图
- 客户分配、销售接收 / 拒绝、潜在客户转正式客户
- 客户详情：资料、跟进时间线、关联报价 / 订单
- 跟进记录：全部 / 我的、搜索、按方式筛选、新增 / 编辑 / 删除
- 服务端行级权限：销售只能看到自己的客户和跟进
- E2E：登录、客户创建、产品创建、分配/接收/转化、跟进

**Phase 3 · 报价与订单（已完成）**

- 报价管理：全部 / 待审 / 我的视图，新建、编辑、明细编辑器、总额自动计算
- 报价审批：提交、通过、驳回（驳回原因必填）、审批记录时间线
- 报价转订单：事务内复制明细、生成订单号、更新报价状态
- 订单管理：全部 / 待审 / 我的视图，订单详情、审批、驳回
- 订单审核通过后自动生成应收款
- 单号生成：`Q-YYYYMM-0001` / `O-YYYYMM-0001`，按月份递增
- E2E：销售建报价 → 财务审批 → 转订单 → 财务审批 → 生成应收

**Phase 4 · 应收与回款（已完成）**

- 应收管理：全部 / 待收 / 已完成，搜索、汇总卡片、登记收款
- 收款登记：金额、对公/对私、日期、备注；金额不得超过待收
- 收款后自动推导应收状态：待收款 / 部分收款 / 完成收款
- 收款记录：按客户、订单号、操作人搜索
- 开票记录：选择已审核订单、专票/普票、抬头/税号/开户行、累计开票校验
- 订单详情可直接跳转“去收款”
- E2E：财务登记收款 → 应收完成 → 创建开票记录

**Phase 5 · 报销、审批中心与看板（已完成）**

- 报销申请：类型、金额、发生日期、事由、附件链接
- 报销审批：通过 / 驳回（原因必填）、标记付款、审批记录
- 审批中心：待办 / 我发起的，聚合报价、订单、报销
- 销售 / 财务工作台图表：近 6 个月成交、费用构成 / 报价状态
- E2E：销售提交报销 → 审批中心待办 → 财务通过 → 标记付款

**Phase 6 · 交付准备（已完成）**

- 13 张界面截图（登录、工作台、客户、报价、订单、应收、审批、报销、产品、用户）
- 截图脚本 `npm run screenshots`
- 架构说明、演示脚本、面试问答
- Netlify + Neon 部署说明（Vercel 备选）
- 说明：仓库未绑定云账号，实际上线需要按 `DEPLOY.md` 使用自己的 Netlify / Neon

## 技术栈

| 层 | 选择 |
| --- | --- |
| 框架 | Next.js 15（App Router） |
| 语言 | TypeScript |
| UI | Tailwind CSS v4、Radix UI、Lucide |
| 图表 | Recharts |
| 表单 | React Hook Form + Zod |
| 数据 | Prisma 6 + SQLite（本地）/ PostgreSQL（部署） |
| 登录 | Auth.js v5（Credentials + JWT） |
| 测试 | Vitest（单元）+ Playwright（E2E） |

## 本地启动

```bash
npm install
copy .env.example .env
npm run db:push
npm run db:seed
npm run dev
```

打开 `http://localhost:3000`。

### 演示账号

| 角色 | 邮箱 | 密码 |
| --- | --- | --- |
| 系统管理员 | `admin@atlas.local` | `Admin123!` |
| 销售 | `sales@atlas.local` | `Sales123!` |
| 财务 | `finance@atlas.local` | `Finance123!` |

登录页支持一键登录，方便演示和面试。

## 目录

```text
prisma/
  schema.prisma       数据模型
  seed.ts             演示数据
src/
  app/
    (app)/            登录后的应用页面（dashboard、customers、products、follow-ups、quotes、orders、finance）
    login/            登录页
    api/auth/         Auth.js 路由
  components/
    layout/           侧边栏、顶栏、应用外壳
    ui/               基础 UI 组件
  lib/
    db.ts             Prisma 单例
    money.ts          金额（整数分）
    status.ts         状态流转守卫
    permissions.ts    角色权限
  auth.ts             Auth.js 配置
tests/                单元测试
```

## 业务规则

- **金额**：全部以整数“分”存储和计算，展示时格式化为人民币；避免浮点误差。
- **状态**：使用字符串常量，服务端用 `status.ts` 的守卫校验流转，数据库保持可迁移性。
- **报价**：草稿 → 待审 → 通过/驳回；通过后才能转订单；报价转订单后不可再改。
- **订单**：待审 → 通过/驳回；通过后在同一事务内生成应收。
- **应收**：待收款 / 部分收款 / 完成收款，由收款金额自动推导；收款不得超过待收。
- **开票**：按订单累计开票，累计金额不得超过订单总额。
- **报销**：提交 → 待审批 → 通过/驳回；通过后可标记付款。
- **权限**：销售只看自己的客户、报价、订单和报销；财务看全量财务数据并审批；管理员拥有全部菜单。

## 脚本

```bash
npm run dev          # 开发服务器
npm run build        # 生产构建
npm run lint         # ESLint
npm run typecheck    # TypeScript
npm test             # Vitest
npm run db:push      # 同步 SQLite 结构
npm run db:seed      # 重置并写入演示数据
npm run db:studio    # Prisma Studio
npm run screenshots  # 重新生成 docs/screenshots（需先启动 dev）
```

## 部署说明

本地使用 SQLite 以便零配置启动；线上使用 Netlify + Neon。

```bash
npm run db:pg:push   # 切换到 PostgreSQL 并建表（读取 .env.production.local）
npm run db:pg:seed   # 写入演示数据（只执行一次）
npm run db:sqlite:generate  # 切回本地 SQLite 开发
```

Netlify 构建设置、环境变量和验收步骤见 [`DEPLOY.md`](DEPLOY.md)。状态字段刻意使用字符串而不是原生 enum，便于在 SQLite 与 PostgreSQL 之间切换。

## 参考素材

`管培生记录/` 与 `素材/` 是原始培训和截图资料，仅用于需求参考，已在 `.gitignore` 中排除，不属于应用代码。

## License

Personal portfolio project. 不包含任何真实客户数据，不用于商业用途。
