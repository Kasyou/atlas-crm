import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, FileText, Wallet } from "lucide-react";

import { auth } from "@/auth";
import { ApprovalTimeline } from "@/components/approval-timeline";
import { OrderActions } from "@/components/orders/order-actions";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { canApproveOrder, canViewOrder } from "@/lib/sales-access";
import { formatDate, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id: userId, role } = session.user;
  const { id } = await params;

  const order = await db.order.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, name: true } },
      owner: { select: { id: true, name: true } },
      items: {
        include: { product: { select: { name: true, unit: true } } },
      },
      quote: { select: { id: true, quoteNo: true, name: true, status: true } },
      receivable: {
        select: {
          id: true,
          status: true,
          totalCents: true,
          receivedCents: true,
        },
      },
    },
  });

  if (!order || !canViewOrder(role, userId, order)) {
    notFound();
  }

  const events = await db.approvalEvent.findMany({
    where: { entityType: "ORDER", entityId: order.id },
    orderBy: { createdAt: "asc" },
    include: { actor: { select: { name: true } } },
  });

  const receivableOutstanding = order.receivable
    ? Math.max(
        order.receivable.totalCents - order.receivable.receivedCents,
        0,
      )
    : 0;

  return (
    <div className="space-y-5">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        返回订单列表
      </Link>

      <PageHeader
        eyebrow={`${ROLE_LABELS[role] ?? role} · 订单详情`}
        title={order.name}
        description={`${order.orderNo} · ${order.customer.name} · ${formatDate(order.createdAt)}`}
        actions={
          canApproveOrder(role) && order.status === "PENDING" ? (
            <OrderActions order={order} canApprove />
          ) : null
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">订单明细</CardTitle>
            <span className="text-xs text-slate-400">
              {order.items.length} 条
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
                  {order.items.map((item) => (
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
                      订单总额
                    </td>
                    <td className="pt-3 text-right text-base font-semibold tabular-nums text-slate-900">
                      {formatCents(order.totalCents)}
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
              <CardTitle className="text-base">订单信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">状态</span>
                <StatusBadge kind="order" status={order.status} />
              </div>
              <Info label="订单号" value={order.orderNo} />
              <Info label="客户" value={order.customer.name} />
              <Info label="负责人" value={order.owner.name} />
              <Info label="创建时间" value={formatDateTime(order.createdAt)} />
              <Info
                label="提交时间"
                value={order.submittedAt ? formatDateTime(order.submittedAt) : "-"}
              />
              <Info
                label="审批时间"
                value={order.decidedAt ? formatDateTime(order.decidedAt) : "-"}
              />
              {order.rejectReason ? (
                <div className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">
                  驳回原因：{order.rejectReason}
                </div>
              ) : null}
              {order.remark ? (
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-400">备注</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                    {order.remark}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">关联报价</CardTitle>
            </CardHeader>
            <CardContent>
              {order.quote ? (
                <Link
                  href={`/quotes/${order.quote.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5 hover:bg-slate-50"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {order.quote.quoteNo}
                    </p>
                    <p className="text-xs text-slate-400">{order.quote.name}</p>
                  </div>
                  <FileText className="h-4 w-4 text-slate-400" />
                </Link>
              ) : (
                <p className="text-sm text-slate-400">独立订单，无关联报价</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">应收</CardTitle>
            </CardHeader>
            <CardContent>
              {order.receivable ? (
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">状态</span>
                    <StatusBadge
                      kind="receivable"
                      status={order.receivable.status}
                    />
                  </div>
                  <Info
                    label="应收总额"
                    value={formatCents(order.receivable.totalCents)}
                  />
                  <Info
                    label="已收金额"
                    value={formatCents(order.receivable.receivedCents)}
                  />
                  <Info
                    label="待收金额"
                    value={formatCents(receivableOutstanding)}
                  />
                  {(role === "FINANCE" || role === "ADMIN") && (
                    <Button asChild variant="outline" size="sm" className="w-full">
                      <Link
                        href={`/finance/receivables?q=${encodeURIComponent(
                          order.orderNo,
                        )}`}
                      >
                        去收款
                      </Link>
                    </Button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Wallet className="h-4 w-4" />
                  订单审核通过后生成应收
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
