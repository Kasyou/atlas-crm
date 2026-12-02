import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { Plus, ReceiptText, Search } from "lucide-react";

import { auth } from "@/auth";
import { FinanceNav } from "@/components/finance/finance-nav";
import { InvoiceDialog } from "@/components/finance/invoice-dialog";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { INVOICE_TYPE_LABELS, ROLE_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { firstParam, parsePage } from "@/lib/search-params";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "开票记录" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 10;

export default async function InvoicesPage({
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

  const where: Prisma.InvoiceWhereInput = {};
  if (q) {
    where.OR = [
      { invoiceNo: { contains: q } },
      { title: { contains: q } },
      { order: { orderNo: { contains: q } } },
      { customer: { name: { contains: q } } },
    ];
  }

  const [total, invoices, approvedOrders] = await Promise.all([
    db.invoice.count({ where }),
    db.invoice.findMany({
      where,
      orderBy: { issuedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        customer: { select: { name: true } },
        order: { select: { id: true, orderNo: true, name: true } },
        createdBy: { select: { name: true } },
      },
    }),
    db.order.findMany({
      where: { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { name: true } },
        invoices: { select: { amountCents: true } },
      },
    }),
  ]);

  const orderOptions = approvedOrders
    .map((order) => {
      const invoicedCents = order.invoices.reduce(
        (sum, invoice) => sum + invoice.amountCents,
        0,
      );
      return {
        id: order.id,
        orderNo: order.orderNo,
        customerName: order.customer.name,
        totalCents: order.totalCents,
        invoicedCents,
        invoiceableCents: order.totalCents - invoicedCents,
      };
    })
    .filter((order) => order.invoiceableCents > 0);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${ROLE_LABELS[session.user.role] ?? session.user.role} · 财务`}
        title="开票记录"
        description="按订单开票，累计开票金额不能超过订单总额。"
        actions={
          orderOptions.length > 0 ? (
            <InvoiceDialog
              orders={orderOptions}
              trigger={
                <Button>
                  <Plus className="h-4 w-4" />
                  新增开票
                </Button>
              }
            />
          ) : null
        }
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
                placeholder="搜索发票号 / 抬头 / 订单"
                className="w-72 pl-8"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              筛选
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/finance/invoices">重置</Link>
            </Button>
          </form>

          {invoices.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={ReceiptText}
                title="还没有开票记录"
                description="订单审核通过后，可以在右上角新增开票。"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                    <th className="px-4 py-2.5 font-medium">发票号</th>
                    <th className="px-4 py-2.5 font-medium">订单</th>
                    <th className="px-4 py-2.5 font-medium">客户</th>
                    <th className="px-4 py-2.5 font-medium">类型</th>
                    <th className="px-4 py-2.5 text-right font-medium">金额</th>
                    <th className="px-4 py-2.5 font-medium">抬头</th>
                    <th className="px-4 py-2.5 font-medium">开票日期</th>
                    <th className="px-4 py-2.5 font-medium">操作人</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {invoices.map((invoice) => (
                    <tr key={invoice.id} className="align-middle">
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">
                        {invoice.invoiceNo}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/orders/${invoice.order.id}`}
                          className="font-medium text-slate-800 hover:text-blue-700"
                        >
                          {invoice.order.orderNo}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {invoice.customer.name}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary">
                          {INVOICE_TYPE_LABELS[invoice.type] ?? invoice.type}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-900">
                        {formatCents(invoice.amountCents)}
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3 text-slate-600">
                        {invoice.title}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatDate(invoice.issuedAt)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {invoice.createdBy?.name ?? "-"}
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
            basePath="/finance/invoices"
            searchParams={params}
          />
        </CardContent>
      </Card>
    </div>
  );
}
