import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { BadgeDollarSign, Search } from "lucide-react";

import { auth } from "@/auth";
import { FinanceNav } from "@/components/finance/finance-nav";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  PAYMENT_METHOD_LABELS,
  ROLE_LABELS,
} from "@/lib/constants";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { firstParam, parsePage } from "@/lib/search-params";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "收款记录" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 12;

export default async function PaymentsPage({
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
  const q = firstParam(params.q)?.trim() ?? "";
  const page = parsePage(params.page);

  const where: Prisma.PaymentWhereInput = {};
  if (q) {
    where.OR = [
      { receivable: { customer: { name: { contains: q } } } },
      { receivable: { order: { orderNo: { contains: q } } } },
      { operator: { name: { contains: q } } },
    ];
  }

  const [total, payments] = await Promise.all([
    db.payment.count({ where }),
    db.payment.findMany({
      where,
      orderBy: { paidAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        operator: { select: { name: true } },
        receivable: {
          include: {
            customer: { select: { name: true } },
            order: { select: { id: true, orderNo: true, name: true } },
          },
        },
      },
    }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${ROLE_LABELS[session.user.role] ?? session.user.role} · 财务`}
        title="收款记录"
        description="每一笔回款都关联到应收单和订单，金额不可超过待收。"
      />

      <FinanceNav />

      <Card>
        <CardContent className="p-0">
          <form
            method="get"
            className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                name="q"
                defaultValue={q}
                placeholder="搜索客户 / 订单号 / 操作人"
                className="w-72 pl-8"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              筛选
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/finance/payments">重置</Link>
            </Button>
          </form>

          {payments.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={BadgeDollarSign}
                title="还没有收款记录"
                description="在应收页面点击“收款”登记第一笔回款。"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                    <th className="px-4 py-2.5 font-medium">收款金额</th>
                    <th className="px-4 py-2.5 font-medium">方式</th>
                    <th className="px-4 py-2.5 font-medium">日期</th>
                    <th className="px-4 py-2.5 font-medium">订单</th>
                    <th className="px-4 py-2.5 font-medium">客户</th>
                    <th className="px-4 py-2.5 font-medium">操作人</th>
                    <th className="px-4 py-2.5 font-medium">备注</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {payments.map((payment) => (
                    <tr key={payment.id} className="align-middle">
                      <td className="px-4 py-3 font-medium tabular-nums text-slate-900">
                        {formatCents(payment.amountCents)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary">
                          {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatDate(payment.paidAt)}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/orders/${payment.receivable.order.id}`}
                          className="font-medium text-slate-800 hover:text-blue-700"
                        >
                          {payment.receivable.order.orderNo}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {payment.receivable.customer.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {payment.operator.name}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {payment.remark || "-"}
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
            basePath="/finance/payments"
            searchParams={params}
          />
        </CardContent>
      </Card>
    </div>
  );
}
