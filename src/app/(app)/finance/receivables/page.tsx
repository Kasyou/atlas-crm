import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { Search, Wallet } from "lucide-react";

import { auth } from "@/auth";
import { FinanceNav } from "@/components/finance/finance-nav";
import { PaymentDialog } from "@/components/finance/payment-dialog";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { TabLinks } from "@/components/tab-links";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { ROLE_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { firstParam, parsePage } from "@/lib/search-params";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "应收管理" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 10;

export default async function ReceivablesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "FINANCE" && session.user.role !== "ADMIN") {
    notFound();
  }

  const params = await searchParams;
  const rawTab = firstParam(params.tab);
  const tabs = [
    { value: "all", label: "全部应收" },
    { value: "pending", label: "待收" },
    { value: "paid", label: "已完成" },
  ];
  const tab = tabs.some((item) => item.value === rawTab)
    ? (rawTab as string)
    : "all";
  const q = firstParam(params.q)?.trim() ?? "";
  const page = parsePage(params.page);

  const where: Prisma.ReceivableWhereInput = {};
  if (tab === "pending") where.status = { in: ["PENDING", "PARTIAL"] };
  if (tab === "paid") where.status = "PAID";
  if (q) {
    where.OR = [
      { customer: { name: { contains: q } } },
      { order: { orderNo: { contains: q } } },
    ];
  }

  const [total, receivables, aggregate] = await Promise.all([
    db.receivable.count({ where }),
    db.receivable.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        customer: { select: { name: true } },
        order: { select: { id: true, orderNo: true, name: true } },
      },
    }),
    db.receivable.aggregate({
      _sum: { totalCents: true, receivedCents: true },
    }),
  ]);

  const totalCents = aggregate._sum.totalCents ?? 0;
  const receivedCents = aggregate._sum.receivedCents ?? 0;
  const outstandingCents = Math.max(totalCents - receivedCents, 0);
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${ROLE_LABELS[session.user.role] ?? session.user.role} · 财务`}
        title="应收管理"
        description="订单审核通过后自动生成应收，收款登记会同步更新状态。"
      />

      <FinanceNav />

      <div className="grid gap-3 md:grid-cols-3">
        <StatCard
          label="应收总额"
          value={formatCents(totalCents)}
          icon={Wallet}
          tone="violet"
        />
        <StatCard
          label="已收金额"
          value={formatCents(receivedCents)}
          icon={Wallet}
          tone="emerald"
        />
        <StatCard
          label="待收金额"
          value={formatCents(outstandingCents)}
          icon={Wallet}
          tone="amber"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="px-4 pt-3">
            <TabLinks tabs={tabs} current={tab} basePath="/finance/receivables" />
          </div>

          <form
            method="get"
            className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3"
          >
            <input type="hidden" name="tab" value={tab} />
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                name="q"
                defaultValue={q}
                placeholder="搜索客户 / 订单号"
                className="w-64 pl-8"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              筛选
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/finance/receivables?tab=${tab}`}>重置</Link>
            </Button>
          </form>

          {receivables.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={Wallet}
                title="没有应收记录"
                description="订单审核通过后会自动生成应收。"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                    <th className="px-4 py-2.5 font-medium">订单</th>
                    <th className="px-4 py-2.5 font-medium">客户</th>
                    <th className="px-4 py-2.5 text-right font-medium">应收总额</th>
                    <th className="px-4 py-2.5 text-right font-medium">已收</th>
                    <th className="px-4 py-2.5 text-right font-medium">待收</th>
                    <th className="px-4 py-2.5 font-medium">状态</th>
                    <th className="px-4 py-2.5 font-medium">创建</th>
                    <th className="px-4 py-2.5 text-right font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {receivables.map((receivable) => {
                    const outstanding = Math.max(
                      receivable.totalCents - receivable.receivedCents,
                      0,
                    );
                    return (
                      <tr key={receivable.id} className="align-middle">
                        <td className="px-4 py-3">
                          <Link
                            href={`/orders/${receivable.order.id}`}
                            className="font-medium text-slate-900 hover:text-blue-700"
                          >
                            {receivable.order.name}
                          </Link>
                          <p className="text-xs text-slate-400">
                            {receivable.order.orderNo}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {receivable.customer.name}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                          {formatCents(receivable.totalCents)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-emerald-700">
                          {formatCents(receivable.receivedCents)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-900">
                          {formatCents(outstanding)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            kind="receivable"
                            status={receivable.status}
                          />
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {formatDate(receivable.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {outstanding > 0 ? (
                            <PaymentDialog
                              receivable={{
                                id: receivable.id,
                                orderNo: receivable.order.orderNo,
                                customerName: receivable.customer.name,
                                totalCents: receivable.totalCents,
                                receivedCents: receivable.receivedCents,
                                outstandingCents: outstanding,
                              }}
                              trigger={
                                <Button size="sm" variant="outline">
                                  收款
                                </Button>
                              }
                            />
                          ) : (
                            <span className="text-xs text-slate-400">已完成</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            basePath="/finance/receivables"
            searchParams={params}
          />
        </CardContent>
      </Card>
    </div>
  );
}
