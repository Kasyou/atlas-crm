import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import {
  BadgeDollarSign,
  ClipboardCheck,
  FileText,
  ShoppingCart,
  Users,
  Wallet,
} from "lucide-react";

import { auth } from "@/auth";
import {
  ExpensePieChart,
  QuoteStatusChart,
  SalesTrendChart,
} from "@/components/dashboard/charts";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  EXPENSE_TYPE_LABELS,
  QUOTE_STATUS_LABELS,
  ROLE_LABELS,
} from "@/lib/constants";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PendingItem = {
  id: string;
  kind: "quote" | "order" | "expense";
  label: string;
  title: string;
  subtitle: string;
  amountCents: number;
  date: Date | null;
  href?: string;
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id: userId, role } = session.user;
  const isSales = role === "SALES";
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const customerWhere: Prisma.CustomerWhereInput = isSales
    ? { ownerId: userId }
    : {};
  const quoteWhere: Prisma.QuoteWhereInput = isSales ? { ownerId: userId } : {};
  const orderWhere: Prisma.OrderWhereInput = isSales ? { ownerId: userId } : {};
  const receivableWhere: Prisma.ReceivableWhereInput = isSales
    ? { order: { ownerId: userId } }
    : {};
  const expenseWhere: Prisma.ExpenseWhereInput = isSales
    ? { applicantId: userId }
    : {};
  const paymentWhere: Prisma.PaymentWhereInput = {
    paidAt: { gte: monthStart },
    ...(isSales ? { receivable: { order: { ownerId: userId } } } : {}),
  };

  const [
    customerCount,
    newCustomerCount,
    pendingQuoteCount,
    pendingOrderCount,
    pendingExpenseCount,
    receivableAgg,
    paymentAgg,
    paymentCount,
    recentQuotes,
    recentOrders,
    pendingQuotes,
    pendingOrders,
    pendingExpenses,
  ] = await Promise.all([
    db.customer.count({ where: customerWhere }),
    db.customer.count({
      where: { ...customerWhere, createdAt: { gte: monthStart } },
    }),
    db.quote.count({ where: { ...quoteWhere, status: "PENDING" } }),
    db.order.count({ where: { ...orderWhere, status: "PENDING" } }),
    db.expense.count({ where: { ...expenseWhere, status: "PENDING" } }),
    db.receivable.aggregate({
      where: receivableWhere,
      _sum: { totalCents: true, receivedCents: true },
    }),
    db.payment.aggregate({
      where: paymentWhere,
      _sum: { amountCents: true },
    }),
    db.payment.count({ where: paymentWhere }),
    db.quote.findMany({
      where: quoteWhere,
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: { customer: true, owner: true },
    }),
    db.order.findMany({
      where: orderWhere,
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: { customer: true, owner: true },
    }),
    db.quote.findMany({
      where: { ...quoteWhere, status: "PENDING" },
      orderBy: { submittedAt: "asc" },
      take: 4,
      include: { customer: true, owner: true },
    }),
    db.order.findMany({
      where: { ...orderWhere, status: "PENDING" },
      orderBy: { submittedAt: "asc" },
      take: 4,
      include: { customer: true, owner: true },
    }),
    db.expense.findMany({
      where: { ...expenseWhere, status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: 4,
      include: { applicant: true },
    }),
  ]);

  const receivableTotal = receivableAgg._sum.totalCents ?? 0;
  const receivableReceived = receivableAgg._sum.receivedCents ?? 0;
  const outstanding = Math.max(receivableTotal - receivableReceived, 0);
  const collectionRate =
    receivableTotal > 0
      ? Math.round((receivableReceived / receivableTotal) * 100)
      : 0;
  const monthCollected = paymentAgg._sum.amountCents ?? 0;

  const pending: PendingItem[] = [
    ...pendingQuotes.map((quote) => ({
      id: quote.id,
      kind: "quote" as const,
      label: "报价",
      title: quote.name,
      subtitle: `${quote.customer.name} · ${quote.owner.name}`,
      amountCents: quote.totalCents,
      date: quote.submittedAt,
      href: `/quotes/${quote.id}`,
    })),
    ...pendingOrders.map((order) => ({
      id: order.id,
      kind: "order" as const,
      label: "订单",
      title: order.name,
      subtitle: `${order.customer.name} · ${order.owner.name}`,
      amountCents: order.totalCents,
      date: order.submittedAt,
      href: `/orders/${order.id}`,
    })),
    ...pendingExpenses.map((expense) => ({
      id: expense.id,
      kind: "expense" as const,
      label: "报销",
      title: expense.description ?? "报销申请",
      subtitle: `${expense.applicant.name} · ${EXPENSE_TYPE_LABELS[expense.type] ?? expense.type}`,
      amountCents: expense.amountCents,
      date: expense.createdAt,
    })),
  ]
    .sort((a, b) => (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0))
    .slice(0, 6);

  const customerLabel = isSales ? "我的客户" : "客户总数";
  const pendingLabel = isSales ? "我的待审" : "待审单据";
  const receivableLabel = isSales ? "我的应收待收" : "应收待收";
  const paymentLabel = isSales ? "我的本月回款" : "本月回款";
  const isFinanceView = role === "FINANCE" || role === "ADMIN";

  const sixMonthsStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const [salesOrders, quoteStatusGroups, expenseTypeGroups] = await Promise.all([
    db.order.findMany({
      where: {
        ...orderWhere,
        status: "APPROVED",
        createdAt: { gte: sixMonthsStart },
      },
      select: { createdAt: true, totalCents: true },
    }),
    db.quote.groupBy({
      by: ["status"],
      where: quoteWhere,
      _count: { _all: true },
    }),
    db.expense.groupBy({
      by: ["type"],
      where: isFinanceView ? {} : { applicantId: userId },
      _sum: { amountCents: true },
    }),
  ]);

  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: `${date.getMonth() + 1}月`,
    };
  });
  const salesByMonth = new Map<string, number>();
  for (const order of salesOrders) {
    const date = new Date(order.createdAt);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    salesByMonth.set(key, (salesByMonth.get(key) ?? 0) + order.totalCents);
  }
  const salesTrend = months.map((month) => ({
    month: month.label,
    amountCents: salesByMonth.get(month.key) ?? 0,
  }));

  const quoteStatusData = [
    "DRAFT",
    "PENDING",
    "APPROVED",
    "REJECTED",
    "CONVERTED",
  ].map((status) => ({
    name: QUOTE_STATUS_LABELS[status] ?? status,
    count:
      quoteStatusGroups.find((group) => group.status === status)?._count._all ??
      0,
  }));

  const expenseData = expenseTypeGroups.map((group) => ({
    name: EXPENSE_TYPE_LABELS[group.type] ?? group.type,
    amountCents: group._sum.amountCents ?? 0,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${formatDate(now)} · ${ROLE_LABELS[role] ?? role}`}
        title={`早上好，${session.user.name ?? "朋友"}`}
        description="客户、报价、订单和回款的关键数字，都在这里。"
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={customerLabel}
          value={String(customerCount)}
          hint={`本月新增 ${newCustomerCount} 位`}
          icon={Users}
          tone="blue"
        />
        <StatCard
          label={pendingLabel}
          value={String(pendingQuoteCount + pendingOrderCount)}
          hint={`报价 ${pendingQuoteCount} · 订单 ${pendingOrderCount} · 报销 ${pendingExpenseCount}`}
          icon={ClipboardCheck}
          tone="amber"
        />
        <StatCard
          label={receivableLabel}
          value={formatCents(outstanding)}
          hint={`回款率 ${collectionRate}%`}
          icon={Wallet}
          tone="violet"
        />
        <StatCard
          label={paymentLabel}
          value={formatCents(monthCollected)}
          hint={`${paymentCount} 笔收款`}
          icon={BadgeDollarSign}
          tone="emerald"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>近 6 个月成交</CardTitle>
            <CardDescription>审核通过订单的金额趋势。</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesTrendChart data={salesTrend} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{isFinanceView ? "费用构成" : "报价状态"}</CardTitle>
            <CardDescription>
              {isFinanceView
                ? "按报销类型汇总已提交的金额。"
                : "我的报价在各状态下的数量分布。"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isFinanceView ? (
              <ExpensePieChart data={expenseData} />
            ) : (
              <QuoteStatusChart data={quoteStatusData} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>最近报价</CardTitle>
              <CardDescription>按更新时间排序，展示最近 6 条。</CardDescription>
            </div>
            <FileText className="h-5 w-5 text-slate-300" />
          </CardHeader>
          <CardContent>
            {recentQuotes.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                还没有报价记录
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                      <th className="pb-2 font-medium">报价单</th>
                      <th className="pb-2 font-medium">客户</th>
                      <th className="pb-2 text-right font-medium">金额</th>
                      <th className="pb-2 pl-4 font-medium">状态</th>
                      <th className="pb-2 font-medium">负责人</th>
                      <th className="pb-2 text-right font-medium">更新</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {recentQuotes.map((quote) => (
                      <tr key={quote.id} className="text-slate-700">
                        <td className="py-3 pr-3">
                          <Link
                            href={`/quotes/${quote.id}`}
                            className="font-medium text-slate-900 hover:text-blue-700"
                          >
                            {quote.name}
                          </Link>
                          <p className="text-xs text-slate-400">
                            {quote.quoteNo}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-slate-600">
                          {quote.customer.name}
                        </td>
                        <td className="py-3 pr-3 text-right font-medium tabular-nums">
                          {formatCents(quote.totalCents)}
                        </td>
                        <td className="py-3 pl-4 pr-3">
                          <StatusBadge kind="quote" status={quote.status} />
                        </td>
                        <td className="py-3 pr-3 text-slate-600">
                          {quote.owner.name}
                        </td>
                        <td className="py-3 text-right text-xs text-slate-400">
                          {formatDate(quote.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>待处理</CardTitle>
              <CardDescription>
                {isSales ? "我提交、等待审核的单据。" : "等待你处理或关注的单据。"}
              </CardDescription>
            </div>
            <ClipboardCheck className="h-5 w-5 text-slate-300" />
          </CardHeader>
          <CardContent>
            {pending.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                没有待处理单据
              </div>
            ) : (
              <div className="space-y-3">
                {pending.map((item) => (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 px-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                          {item.label}
                        </span>
                        {item.href ? (
                          <Link
                            href={item.href}
                            className="truncate text-sm font-medium text-slate-800 hover:text-blue-700"
                          >
                            {item.title}
                          </Link>
                        ) : (
                          <p className="truncate text-sm font-medium text-slate-800">
                            {item.title}
                          </p>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {item.subtitle}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-medium tabular-nums text-slate-800">
                        {formatCents(item.amountCents)}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatDate(item.date)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-start justify-between space-y-0">
          <div>
            <CardTitle>最近订单</CardTitle>
            <CardDescription>订单审核通过后会自动生成应收款。</CardDescription>
          </div>
          <ShoppingCart className="h-5 w-5 text-slate-300" />
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              还没有订单记录
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                    <th className="pb-2 font-medium">订单</th>
                    <th className="pb-2 font-medium">客户</th>
                    <th className="pb-2 text-right font-medium">金额</th>
                    <th className="pb-2 pl-4 font-medium">状态</th>
                    <th className="pb-2 font-medium">负责人</th>
                    <th className="pb-2 text-right font-medium">创建</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="text-slate-700">
                      <td className="py-3 pr-3">
                        <Link
                          href={`/orders/${order.id}`}
                          className="font-medium text-slate-900 hover:text-blue-700"
                        >
                          {order.name}
                        </Link>
                        <p className="text-xs text-slate-400">{order.orderNo}</p>
                      </td>
                      <td className="py-3 pr-3 text-slate-600">
                        {order.customer.name}
                      </td>
                      <td className="py-3 pr-3 text-right font-medium tabular-nums">
                        {formatCents(order.totalCents)}
                      </td>
                      <td className="py-3 pl-4 pr-3">
                        <StatusBadge kind="order" status={order.status} />
                      </td>
                      <td className="py-3 pr-3 text-slate-600">
                        {order.owner.name}
                      </td>
                      <td className="py-3 text-right text-xs text-slate-400">
                        {formatDate(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
