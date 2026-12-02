import { notFound, redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { ShieldCheck, UserRound, Users } from "lucide-react";

import { auth } from "@/auth";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "用户与角色" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function UsersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") notFound();

  const params = await searchParams;
  const q = Array.isArray(params.q) ? params.q[0] : params.q;
  const where: Prisma.UserWhereInput = q
    ? {
        OR: [
          { name: { contains: q } },
          { email: { contains: q } },
          { phone: { contains: q } },
        ],
      }
    : {};

  const [users, counts] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: [{ role: "asc" }, { name: "asc" }],
    }),
    db.user.groupBy({ by: ["role"], _count: { _all: true } }),
  ]);

  const roleCount = (role: string) =>
    counts.find((item) => item.role === role)?._count._all ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="系统管理员 · 系统"
        title="用户与角色"
        description="系统成员、角色和账号状态。角色决定菜单、数据范围和可执行动作。"
      />

      <div className="grid gap-3 md:grid-cols-3">
        <StatCard
          label="系统管理员"
          value={String(roleCount("ADMIN"))}
          hint="全部菜单与审批"
          icon={ShieldCheck}
          tone="violet"
        />
        <StatCard
          label="销售"
          value={String(roleCount("SALES"))}
          hint="客户、报价、订单、报销"
          icon={UserRound}
          tone="blue"
        />
        <StatCard
          label="财务"
          value={String(roleCount("FINANCE"))}
          hint="审核、应收、收款、开票"
          icon={Users}
          tone="emerald"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <form
            method="get"
            className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3"
          >
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="搜索姓名 / 邮箱 / 手机号"
              className="h-9 w-72 rounded-lg border border-slate-200 bg-white px-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <button
              type="submit"
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              筛选
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                  <th className="px-4 py-2.5 font-medium">姓名</th>
                  <th className="px-4 py-2.5 font-medium">邮箱</th>
                  <th className="px-4 py-2.5 font-medium">手机号</th>
                  <th className="px-4 py-2.5 font-medium">角色</th>
                  <th className="px-4 py-2.5 font-medium">状态</th>
                  <th className="px-4 py-2.5 font-medium">加入时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {users.map((user) => (
                  <tr key={user.id} className="align-middle">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {user.name}
                      {user.id === session.user.id ? (
                        <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                          当前登录
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{user.email}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {user.phone || "-"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          user.role === "ADMIN"
                            ? "default"
                            : user.role === "FINANCE"
                              ? "success"
                              : "secondary"
                        }
                      >
                        {ROLE_LABELS[user.role] ?? user.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={user.active ? "success" : "secondary"}>
                        {user.active ? "已启用" : "已停用"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {formatDate(user.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
