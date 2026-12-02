import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { Search, ShoppingCart } from "lucide-react";

import { auth } from "@/auth";
import { OrderActions } from "@/components/orders/order-actions";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { StatusBadge } from "@/components/status-badge";
import { TabLinks } from "@/components/tab-links";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { ROLE_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { canApproveOrder } from "@/lib/sales-access";
import { firstParam, parsePage } from "@/lib/search-params";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "订单管理" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 10;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id: userId, role } = session.user;
  const isSales = role === "SALES";

  const params = await searchParams;
  const rawTab = firstParam(params.tab);
  const tabs = [
    { value: "all", label: "全部订单" },
    { value: "pending", label: "待审订单" },
    { value: "mine", label: "我的订单" },
  ];
  const tab = tabs.some((item) => item.value === rawTab)
    ? (rawTab as string)
    : isSales
      ? "mine"
      : "all";

  const q = firstParam(params.q)?.trim() ?? "";
  const page = parsePage(params.page);

  const where: Prisma.OrderWhereInput = {};
  if (isSales) where.ownerId = userId;
  if (tab === "pending") where.status = "PENDING";
  if (tab === "mine") where.ownerId = userId;
  if (q) {
    where.OR = [
      { orderNo: { contains: q } },
      { name: { contains: q } },
      { customer: { name: { contains: q } } },
    ];
  }

  const [total, orders] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        customer: { select: { id: true, name: true } },
        owner: { select: { id: true, name: true } },
      },
    }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${ROLE_LABELS[role] ?? role} · 销售`}
        title="订单管理"
        description="报价审核通过后转为订单；订单审核通过会自动生成应收。"
      />

      <Card>
        <CardContent className="p-0">
          <div className="px-4 pt-3">
            <TabLinks tabs={tabs} current={tab} basePath="/orders" />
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
                placeholder="搜索订单号 / 客户"
                className="w-64 pl-8"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              筛选
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/orders?tab=${tab}`}>重置</Link>
            </Button>
          </form>

          {orders.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={ShoppingCart}
                title="没有找到订单"
                description="先创建并审批报价，再转为订单。"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                    <th className="px-4 py-2.5 font-medium">订单</th>
                    <th className="px-4 py-2.5 font-medium">客户</th>
                    <th className="px-4 py-2.5 text-right font-medium">金额</th>
                    <th className="px-4 py-2.5 font-medium">状态</th>
                    <th className="px-4 py-2.5 font-medium">负责人</th>
                    <th className="px-4 py-2.5 font-medium">创建</th>
                    <th className="px-4 py-2.5 text-right font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {orders.map((order) => (
                    <tr key={order.id} className="align-middle">
                      <td className="px-4 py-3">
                        <Link
                          href={`/orders/${order.id}`}
                          className="font-medium text-slate-900 hover:text-blue-700"
                        >
                          {order.name}
                        </Link>
                        <p className="text-xs text-slate-400">{order.orderNo}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {order.customer.name}
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-800">
                        {formatCents(order.totalCents)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge kind="order" status={order.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {order.owner.name}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <OrderActions
                          order={order}
                          canApprove={
                            canApproveOrder(role) && order.status === "PENDING"
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            basePath="/orders"
            searchParams={params}
          />
        </CardContent>
      </Card>
    </div>
  );
}
