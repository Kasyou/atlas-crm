# Atlas CRM — 项目约定

## 项目

- 路径：`D:\WORKS\VibeCoding\CRM\白码CRM系统复刻`
- 性质：个人作品集 CRM，非商用。
- 参考素材在 `管培生记录/`、`素材/`；只读参考，不修改、不删除、不提交到 Git。
- 目标岗位：前端 / 全栈；技术栈 Next.js 15 + TypeScript + Prisma + Auth.js。

## 当前阶段

Phase 1–6 已完成：工程骨架、Prisma 模型、登录、三角色权限、应用外壳、工作台、产品、客户、跟进、分配/接收/转化、报价、报价审批、报价转订单、订单审批、应收生成、应收/收款/开票、报销审批、审批中心、工作台图表、用户与角色、截图、架构/演示/面试文档、部署说明、单元测试与 E2E。

项目已部署到 <https://atlas-crm-kasyou.netlify.app>（Netlify + Neon 免费版）。重新部署或迁移环境按 `DEPLOY.md` 操作。

## 常用命令

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm test
npx prisma db push
npx prisma db seed
npx prisma studio
```

## 约定

- 金额一律用整数分：`xxxCents`。服务端计算小计和总额，不信任客户端传值。
- 状态字段用字符串常量，流转统一走 `src/lib/status.ts` 的守卫；不要直接改状态。
- 权限判断放 `src/lib/permissions.ts`；API / Server Action 必须做服务端校验，不能只隐藏按钮。
- 列表的“全部 / 我的 / 待审 / 待分配”通过服务端 where 条件实现。
- 新建业务单据时用 `DocumentSequence` 生成单号，格式 `Q-YYYYMM-0001` / `O-...` / `E-...`。
- 任何创建/审批/收款动作都要写 `ApprovalEvent`（审计轨迹）。
- 数据库本地 SQLite，部署切 PostgreSQL；不要使用 SQLite 不支持的原生 enum。
- UI 文案中文；代码变量/函数英文；组件保持小而清晰。
- 不复制白码的品牌、Logo、图标或原文案；参考功能和信息架构即可。

## 验证

提交前至少运行：

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

涉及登录/权限/主流程时，启动 dev server 用三个演示账号手动走一遍。
