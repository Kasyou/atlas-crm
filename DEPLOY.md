# 部署到 Vercel + Neon

本项目本地使用 SQLite（零配置），生产建议使用 PostgreSQL。Vercel 的文件系统不持久，不能直接跑 SQLite。

## 1. 准备数据库

1. 在 [Neon](https://neon.tech) 创建项目，拿到 pooled / direct connection string。
2. 本地复制 `.env.example` 为 `.env.production.local`（不要提交），填入：

```env
DATABASE_URL="postgresql://user:password@host/db?sslmode=require"
AUTH_SECRET="用 openssl rand -base64 32 生成"
NEXTAUTH_URL="https://your-app.vercel.app"
```

## 2. 切换 Prisma provider

打开 `prisma/schema.prisma`，把：

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

改成：

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

状态字段刻意使用字符串而不是原生 enum，因此不需要改模型。

## 3. 建表与种子

在本地指向 Neon 的 `DATABASE_URL` 执行：

```bash
npx prisma generate
npx prisma db push
npm run db:seed
```

生产环境首次部署可以执行一次 seed 生成演示账号；之后不要重复 seed，否则会清空业务数据。

## 4. 部署

1. 把仓库推到 GitHub。
2. 在 Vercel 导入项目，Framework 选择 Next.js。
3. 配置环境变量：`DATABASE_URL`、`AUTH_SECRET`、`NEXTAUTH_URL`。
4. Build Command 保持 `npm run build`（`postinstall` 会执行 `prisma generate`）。
5. 部署后访问 `/login`，用演示账号登录。

## 5. 验收

- 三个角色都能登录，菜单不同。
- 销售创建报价 → 财务审批 → 转订单 → 财务审批 → 应收生成。
- 财务登记收款、开票。
- 销售提交报销 → 财务审批 → 标记付款。
- 刷新页面后数据仍在（说明数据库连接正常）。

## 注意

- 目前仓库没有绑定任何真实云账号，部署需要你自己的 Vercel / Neon 账号。
- 如果要保留本地 SQLite 开发，把 provider 改回 `sqlite` 即可；不要同时用两种数据库跑迁移。
- `AUTH_SECRET` 必须是随机长字符串，不能使用示例值。
