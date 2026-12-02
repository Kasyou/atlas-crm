import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, FileText, Pencil } from "lucide-react";

import { auth } from "@/auth";
import { ApprovalTimeline } from "@/components/approval-timeline";
import { PageHeader } from "@/components/page-header";
import { QuoteActions } from "@/components/quotes/quote-actions";
import { QuoteDialog } from "@/components/quotes/quote-dialog";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import {
  canApproveQuote,
  canConvertQuote,
  canEditQuote,
  canViewQuote,
} from "@/lib/sales-access";
import { formatDate, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function QuoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id: userId, role } = session.user;
  const { id } = await params;

  const quote = await db.quote.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, name: true } },
      owner: { select: { id: true, name: true } },
      items: {
        include: {
          product: { select: { name: true, unit: true } },
        },
      },
      order: { select: { id: true, orderNo: true, status: true } },
    },
  });

  if (!quote || !canViewQuote(role, userId, quote)) {
    notFound();
  }

  const events = await db.approvalEvent.findMany({
    where: { entityType: "QUOTE", entityId: quote.id },
    orderBy: { createdAt: "asc" },
    include: { actor: { select: { name: true } } },
  });

  const editable = canEditQuote(role, userId, quote);

  const [customers, products] = editable
    ? await Promise.all([
        db.customer.findMany({
          where:
            role === "SALES"
              ? { ownerId: userId, acceptedAt: { not: null } }
              : {},
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
        db.product.findMany({
          select: {
            id: true,
            name: true,
            unit: true,
            defaultPriceCents: true,
            active: true,
          },
          orderBy: [{ active: "desc" }, { name: "asc" }],
        }),
      ])
    : [[], []];

  return (
    <div className="space-y-5">
      <Link
        href="/quotes"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        返回报价列表
      </Link>

      <PageHeader
        eyebrow={`${ROLE_LABELS[role] ?? role} · 报价详情`}
        title={quote.name}
        description={`${quote.quoteNo} · ${quote.customer.name} · ${formatDate(quote.createdAt)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {editable ? (
              <QuoteDialog
                mode="edit"
                quote={{
                  id: quote.id,
                  name: quote.name,
                  customerId: quote.customerId,
                  remark: quote.remark,
                  items: quote.items.map((item) => ({
                    productId: item.productId,
                    unitPriceCents: item.unitPriceCents,
                    quantity: item.quantity,
                  })),
                }}
                customers={customers}
                products={products}
                trigger={
                  <Button variant="outline">
                    <Pencil className="h-4 w-4" />
                    编辑
                  </Button>
                }
              />
            ) : null}
            {editable ||
            (canApproveQuote(role) && quote.status === "PENDING") ||
            canConvertQuote(role, userId, quote) ? (
              <QuoteActions
                quote={quote}
                canEdit={editable}
                canApprove={
                  canApproveQuote(role) && quote.status === "PENDING"
                }
                canConvert={canConvertQuote(role, userId, quote)}
                canDelete={false}
              />
            ) : null}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">报价明细</CardTitle>
            <span className="text-xs text-slate-400">
              {quote.items.length} 条
            </span>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                    <th className="pb-2 font-medium">产品</th>
                    <th className="pb-2 text-right font-medium">单价</th>
                    <th className="pb-2 text-right font-medium">数量</th>
                    <th className="pb-2 text-right font-medium">小计</th>
                    <th className="w-28 pb-2 pl-4 font-medium">备注</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {quote.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-slate-800">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {item.product.unit}
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-right tabular-nums text-slate-600">
                        {formatCents(item.unitPriceCents)}
                      </td>
                      <td className="py-3 pr-3 text-right tabular-nums text-slate-600">
                        {item.quantity}
                      </td>
                      <td className="py-3 pr-3 text-right font-medium tabular-nums text-slate-800">
                        {formatCents(item.subtotalCents)}
                      </td>
                      <td className="py-3 pl-4 text-slate-500">
                        {item.remark || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} className="pt-3 text-right text-xs text-slate-500">
                      报价总额
                    </td>
                    <td className="pt-3 text-right text-base font-semibold tabular-nums text-slate-900">
                      {formatCents(quote.totalCents)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">报价信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">状态</span>
                <StatusBadge kind="quote" status={quote.status} />
              </div>
              <Info label="报价单号" value={quote.quoteNo} />
              <Info label="客户" value={quote.customer.name} />
              <Info label="负责人" value={quote.owner.name} />
              <Info label="创建时间" value={formatDateTime(quote.createdAt)} />
              <Info
                label="提交时间"
                value={quote.submittedAt ? formatDateTime(quote.submittedAt) : "-"}
              />
              <Info
                label="审批时间"
                value={quote.decidedAt ? formatDateTime(quote.decidedAt) : "-"}
              />
              {quote.rejectReason ? (
                <div className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">
                  驳回原因：{quote.rejectReason}
                </div>
              ) : null}
              {quote.remark ? (
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-400">备注</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                    {quote.remark}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">关联订单</CardTitle>
            </CardHeader>
            <CardContent>
              {quote.order ? (
                <Link
                  href={`/orders/${quote.order.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5 hover:bg-slate-50"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {quote.order.orderNo}
                    </p>
                    <p className="text-xs text-slate-400">查看订单详情</p>
                  </div>
                  <StatusBadge kind="order" status={quote.order.status} />
                </Link>
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <FileText className="h-4 w-4" />
                  审核通过后可转为订单
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">审批记录</CardTitle>
        </CardHeader>
        <CardContent>
          <ApprovalTimeline events={events} />
        </CardContent>
      </Card>
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-xs text-slate-400">{label}</span>
      <span className="text-right text-sm text-slate-700">{value}</span>
    </div>
  );
}
