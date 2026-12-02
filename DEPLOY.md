# 部署到 Netlify + Neon

本项目是 Next.js 全栈应用，包含 Server Actions、Auth.js 和 Prisma。线上需要一个 PostgreSQL；推荐用 Neon 免费版。

**免费额度说明**

- Netlify Free：300 credits/月；生产部署 15 credits、1 GB 带宽 20 credits、1 万请求 2 credits。**额度用完会暂停账号下的站点**，下个月恢复。
- Neon Free：100 CU-hours/月、1 GB 存储；计算空闲 5 分钟后 scale-to-zero，下一次查询几百毫秒唤醒，不需要手动恢复。

对简历展示的低流量来说够用；如果做推广或高频访问，需要升级或换常驻方案。

## 1. 创建 Neon 数据库

1. 在 [Neon](https://neon.tech) 创建项目。
2. 复制两个连接串：
   - **Pooled**：运行时用，host 带 `-pooler`
   - **Direct**：建表和 seed 用，不带 `-pooler`

## 2. 配置本地生产环境文件

复制 `.env.production.example` 为 `.env.production.local`（已被 gitignore）：

```env
# 本地建表/seed 用 Direct
DATABASE_URL="postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require"

AUTH_SECRET="用 openssl rand -base64 32 生成"
NEXTAUTH_URL="https://your-site.netlify.app"
```

## 3. 建表与 seed

```bash
npm run db:pg:push
npm run db:pg:seed
```

说明：

- `db:pg:push` 会从 `prisma/schema.prisma` 生成 `prisma/schema.postgres.prisma`，切到 PostgreSQL 并执行 `db push`。
- `db:pg:seed` 会生成 PostgreSQL 版 Prisma Client，再写入演示数据。
- **seed 只执行一次**；以后部署不要重复执行，否则会清空业务数据。
- 跑完 PG 命令后，本地 SQLite 开发需要切回：

```bash
npm run db:sqlite:generate
```

## 4. 推送到 GitHub

```bash
git add .
git commit -m "chore: netlify deployment config"
git push
```

## 5. 在 Netlify 部署

1. Netlify 后台 → Add new site → Import an existing project → 选择 `Kasyou/atlas-crm`。
2. Build command 由 `netlify.toml` 指定：`npm run build:netlify`。
3. Publish directory：`.next`。
4. Node 版本：`22`（`netlify.toml` 已设置）。
5. 环境变量：

```env
DATABASE_URL=Neon Pooled 连接串
AUTH_SECRET=长随机字符串
NEXTAUTH_URL=https://你的站点.netlify.app
```

6. Deploy。

`netlify.toml` 已经包含：

```toml
[build]
  command = "npm run build:netlify"
  publish = ".next"

[build.environment]
  NODE_VERSION = "22"

[[plugins]]
  package = "@netlify/plugin-nextjs"
```

## 6. 部署后验收

- 三个演示账号都能登录。
- 新增客户/报价/审批/收款等 Server Action 正常。
- 刷新后数据仍在。
- 冷启动后第一次查询约 0.5–1 秒，属正常。
- 检查 Netlify Functions 日志无 Prisma 引擎错误。

## 常见问题

### Prisma 报找不到 query engine

本项目通过 `scripts/sync-postgres-schema.mjs` 自动生成：

```prisma
generator client {
  provider      = "prisma-client-js"
  binaryTargets = ["native", "rhel-openssl-3.0.x"]
}
```

Netlify Functions 运行在 AWS Lambda（RHEL/OpenSSL 3），所以需要 `rhel-openssl-3.0.x`。

### 本地 SQLite 突然不能用了

执行 PG 相关命令后，Prisma Client 被生成成了 PostgreSQL 版本。切回：

```bash
npm run db:sqlite:generate
npm run db:seed
```

### Netlify 站点显示 paused / Site not available

免费版 300 credits 用完了。等下个月重置，或在 Netlify 后台升级。简历展示不要频繁部署/大流量访问。

## 备选：Vercel + Neon

Vercel 对 Next.js 支持更原生，步骤更少。流程相同：Neon 建库 → Prisma 切 PostgreSQL → Vercel 导入 GitHub → 配 `DATABASE_URL`（pooled）、`AUTH_SECRET`、`NEXTAUTH_URL`。Vercel Hobby 仅限个人非商业项目，本项目符合。
