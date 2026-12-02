import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Check,
  MessageSquare,
  Pencil,
  Plus,
  UserPlus,
  X,
} from "lucide-react";

import { auth } from "@/auth";
import { ActionButton } from "@/components/action-button";
import {
  AssignCustomerDialog,
} from "@/components/customers/assign-customer-dialog";
import {
  CustomerDialog,
  type SalesUser,
} from "@/components/customers/customer-dialog";
import { FollowUpDialog } from "@/components/follow-ups/follow-up-dialog";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CUSTOMER_TYPE_LABELS, ROLE_LABELS } from "@/lib/constants";
import {
  canAcceptCustomer,
  canConvertCustomer,
  canEditCustomer,
  canFollowUpCustomer,
  canViewCustomer,
} from "@/lib/customer-access";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { formatDate, formatDateTime } from "@/lib/utils";
import {
  acceptCustomer,
  convertCustomer,
  rejectCustomer,
} from "@/server/customers";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id: userId, role } = session.user;
  const { id } = await params;

  const customer = await db.customer.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
      followUps: {
        orderBy: { followUpDate: "desc" },
        include: { user: { select: { id: true, name: true } } },
      },
      quotes: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          quoteNo: true,
          name: true,
          status: true,
          totalCents: true,
        },
      },
      orders: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          orderNo: true,
          name: true,
          status: true,
          totalCents: true,
        },
      },
      _count: { select: { quotes: true, orders: true, followUps: true } },
    },
  });

  if (!customer || !canViewCustomer(role, userId, customer)) {
    notFound();
  }

  const salesUsers: SalesUser[] =
    role === "ADMIN"
      ? await db.user.findMany({
          where: { role: "SALES", active: true },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : [];

  const editable = canEditCustomer(role, userId, customer);
  const canFollowUp = canFollowUpCustomer(role, userId, customer);
  const canAccept = canAcceptCustomer(role, userId, customer);
  const canConvert = canConvertCustomer(role, userId, customer);
  const pendingAccept = customer.ownerId !== null && customer.acceptedAt === null;

  return (
    <div className="space-y-5">
      <Link
        href="/customers"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        返回客户列表
      </Link>

      <PageHeader
        eyebrow={`${ROLE_LABELS[role] ?? role} · 客户详情`}
        title={customer.name}
        description={`${customer.phone} · ${CUSTOMER_TYPE_LABELS[customer.type] ?? customer.type} · ${formatDate(customer.createdAt)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canFollowUp ? (
              <FollowUpDialog
                mode="create"
                customers={[{ id: customer.id, name: customer.name }]}
                defaultCustomerId={customer.id}
                trigger={
                  <Button>
                    <Plus className="h-4 w-4" />
                    新增跟进
                  </Button>
                }
              />
            ) : null}
            {editable ? (
              <CustomerDialog
                mode="edit"
                customer={{
                  id: customer.id,
                  name: customer.name,
                  phone: customer.phone,
                  type: customer.type,
                  remark: customer.remark,
                  ownerId: customer.ownerId,
                }}
                trigger={
                  <Button variant="outline">
                    <Pencil className="h-4 w-4" />
                    编辑
                  </Button>
                }
              />
            ) : null}
            {role === "ADMIN" ? (
              <AssignCustomerDialog
                customerId={customer.id}
                currentOwnerId={customer.ownerId}
                salesUsers={salesUsers}
                trigger={
                  <Button variant="outline">
                    <UserPlus className="h-4 w-4" />
                    分配
                  </Button>
                }
              />
            ) : null}
            {canAccept ? (
              <>
                <ActionButton
                  action={() => acceptCustomer(customer.id)}
                  label="接收"
                  confirmText="确认接收这个客户？"
                  icon={<Check className="h-4 w-4" />}
                />
                <ActionButton
                  action={() => rejectCustomer(customer.id)}
                  label="拒绝"
                  confirmText="拒绝后客户会回到待分配列表，确认？"
                  variant="outline"
                  icon={<X className="h-4 w-4" />}
                />
              </>
            ) : null}
            {canConvert ? (
              <ActionButton
                action={() => convertCustomer(customer.id)}
                label="转为正式客户"
                confirmText="确认把潜在客户转为正式客户？"
                icon={<ArrowLeft className="h-4 w-4 rotate-180" />}
              />
            ) : null}
          </div>
        }
      />

      {pendingAccept ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          这个客户由管理员分配给你，当前处于“待接收”状态。接收后才能添加跟进。
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">客户资料</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <InfoRow label="客户名称" value={customer.name} />
            <InfoRow label="联系电话" value={customer.phone} />
            <InfoRow
              label="客户类型"
              value={CUSTOMER_TYPE_LABELS[customer.type] ?? customer.type}
            />
            <InfoRow
              label="客户状态"
              value={
                <StatusBadge kind="customer" status={customer.status} />
              }
            />
            <InfoRow label="负责人" value={customer.owner?.name ?? "待分配"} />
            <InfoRow label="创建人" value={customer.createdBy?.name ?? "-"} />
            <InfoRow
              label="创建时间"
              value={formatDateTime(customer.createdAt)}
            />
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs text-slate-400">备注</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                {customer.remark || "暂无备注"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">跟进记录</CardTitle>
              <p className="mt-1 text-xs text-slate-400">
                共 {customer._count.followUps} 条
              </p>
            </div>
            <MessageSquare className="h-5 w-5 text-slate-300" />
          </CardHeader>
          <CardContent>
            {customer.followUps.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                还没有跟进记录
              </div>
            ) : (
              <div className="space-y-5">
                {customer.followUps.map((followUp, index) => (
                  <div key={followUp.id} className="relative flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className="mt-1 h-2.5 w-2.5 rounded-full bg-blue-500 ring-4 ring-blue-50" />
                      {index < customer.followUps.length - 1 ? (
                        <span className="mt-1 w-px flex-1 bg-slate-200" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1 pb-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {followUp.method}
                        </span>
                        <span className="text-xs text-slate-400">
                          {formatDate(followUp.followUpDate)}
                        </span>
                        <span className="text-xs text-slate-400">
                          · {followUp.user.name}
                        </span>
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {followUp.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <RelatedCard
          title="关联报价"
          count={customer._count.quotes}
          empty="还没有报价"
          rows={customer.quotes.map((quote) => ({
            id: quote.id,
            no: quote.quoteNo,
            name: quote.name,
            status: quote.status,
            amountCents: quote.totalCents,
            kind: "quote" as const,
          }))}
        />
        <RelatedCard
          title="关联订单"
          count={customer._count.orders}
          empty="还没有订单"
          rows={customer.orders.map((order) => ({
            id: order.id,
            no: order.orderNo,
            name: order.name,
            status: order.status,
            amountCents: order.totalCents,
            kind: "order" as const,
          }))}
        />
      </div>
    </div>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-xs text-slate-400">{label}</span>
      <span className="text-right text-sm text-slate-700">{value}</span>
    </div>
  );
}

function RelatedCard({
  title,
  count,
  empty,
  rows,
}: {
  title: string;
  count: number;
  empty: string;
  rows: Array<{
    id: string;
    no: string;
    name: string;
    status: string;
    amountCents: number;
    kind: "quote" | "order";
  }>;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{title}</CardTitle>
        <span className="text-xs text-slate-400">共 {count} 条</span>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">{empty}</div>
        ) : (
          <div className="divide-y divide-slate-50">
            {rows.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <Link
                  href={
                    row.kind === "quote"
                      ? `/quotes/${row.id}`
                      : `/orders/${row.id}`
                  }
                  className="min-w-0 hover:text-blue-700"
                >
                  <p className="truncate text-sm font-medium">
                    {row.name}
                  </p>
                  <p className="text-[11px] text-slate-400">{row.no}</p>
                </Link>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-sm tabular-nums text-slate-700">
                    {formatCents(row.amountCents)}
                  </span>
                  <StatusBadge
                    kind={row.kind === "quote" ? "quote" : "order"}
                    status={row.status}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
