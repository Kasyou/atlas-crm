import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardCheck, FileText, Search, ShoppingCart } from "lucide-react";

import { auth } from "@/auth";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { TabLinks } from "@/components/tab-links";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { ROLE_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { firstParam } from "@/lib/search-params";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "审批中心" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type ApprovalItem = {
  id: string;
  kind: "quote" | "order" | "expense";
  typeLabel: string;
  title: string;
  subtitle: string;
  amountCents: number;
  status: string;
  date: Date | null;
  href: string;
};

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id: userId, role } = session.user;
  const isSales = role === "SALES";

  const params = await searchParams;
  const tab = firstParam(params.tab) === "mine" ? "mine" : "pending";
  const q = firstParam(params.q)?.trim() ?? "";

  const quoteWhere =
    tab === "pending"
      ? { status: "PENDING", ...(isSales ? { ownerId: userId } : {}) }
      : { ownerId: userId };
  const orderWhere =
    tab === "pending"
      ? { status: "PENDING", ...(isSales ? { ownerId: userId } : {}) }
      : { ownerId: userId };
  const expenseWhere =
    tab === "pending"
      ? { status: "PENDING", ...(isSales ? { applicantId: userId } : {}) }
      : { applicantId: userId };

  const [quotes, orders, expenses] = await Promise.all([
    db.quote.findMany({
      where: {
        ...quoteWhere,
        ...(q
          ? {
              OR: [
                { quoteNo: { contains: q } },
                { name: { contains: q } },
                { customer: { name: { contains: q } } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: {
        customer: { select: { name: true } },
        owner: { select: { name: true } },
      },
    }),
    db.order.findMany({
      where: {
        ...orderWhere,
        ...(q
          ? {
              OR: [
                { orderNo: { contains: q } },
                { name: { contains: q } },
                { customer: { name: { contains: q } } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: {
        customer: { select: { name: true } },
        owner: { select: { name: true } },
      },
    }),
    db.expense.findMany({
      where: {
        ...expenseWhere,
        ...(q
          ? {
              OR: [
                { expenseNo: { contains: q } },
                { description: { contains: q } },
                { applicant: { name: { contains: q } } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { applicant: { select: { name: true } } },
    }),
  ]);

  const items: ApprovalItem[] = [
    ...quotes.map((quote) => ({
      id: quote.id,
      kind: "quote" as const,
      typeLabel: "报价",
      title: quote.name,
      subtitle: `${quote.customer.name} · ${quote.owner.name}`,
      amountCents: quote.totalCents,
      status: quote.status,
      date: quote.submittedAt ?? quote.updatedAt,
      href: `/quotes/${quote.id}`,
    })),
    ...orders.map((order) => ({
      id: order.id,
      kind: "order" as const,
      typeLabel: "订单",
      title: order.name,
      subtitle: `${order.customer.name} · ${order.owner.name}`,
      amountCents: order.totalCents,
      status: order.status,
      date: order.submittedAt ?? order.updatedAt,
      href: `/orders/${order.id}`,
    })),
    ...expenses.map((expense) => ({
      id: expense.id,
      kind: "expense" as const,
      typeLabel: "报销",
      title: expense.description || "报销申请",
      subtitle: `${expense.applicant.name} · ${expense.expenseNo}`,
      amountCents: expense.amountCents,
      status: expense.status,
      date: expense.createdAt,
      href: `/finance/expenses/${expense.id}`,
    })),
  ]
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))
    .slice(0, 20);

  const roleLabel = ROLE_LABELS[role] ?? role;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${roleLabel} · 协同`}
        title="审批中心"
        description={
          isSales
            ? "查看我发起、等待财务处理的单据。"
            : "集中处理报价、订单和报销审批。"
        }
      />

      <Card>
        <CardContent className="p-0">
          <div className="px-4 pt-3">
            <TabLinks
              tabs={[
                { value: "pending", label: "待办" },
                { value: "mine", label: "我发起的" },
              ]}
              current={tab}
              basePath="/approvals"
            />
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
                placeholder="搜索单号 / 客户 / 申请人"
                className="w-72 pl-8"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              筛选
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/approvals?tab=${tab}`}>重置</Link>
            </Button>
          </form>

          {items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={ClipboardCheck}
                title={tab === "pending" ? "没有待办" : "还没有发起记录"}
                description={
                  tab === "pending"
                    ? "所有单据都处理完了。"
                    : "从报价、订单或报销页面发起第一张单据。"
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {items.map((item) => (
                <div
                  key={`${item.kind}-${item.id}`}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      {item.kind === "quote" ? (
                        <FileText className="h-4 w-4" />
                      ) : item.kind === "order" ? (
                        <ShoppingCart className="h-4 w-4" />
                      ) : (
                        <ClipboardCheck className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                          {item.typeLabel}
                        </span>
                        <Link
                          href={item.href}
                          className="truncate text-sm font-medium text-slate-900 hover:text-blue-700"
                        >
                          {item.title}
                        </Link>
                        <StatusBadge
                          kind={item.kind}
                          status={item.status}
                        />
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 sm:justify-end">
                    <div className="text-right">
                      <p className="text-sm font-medium tabular-nums text-slate-800">
                        {formatCents(item.amountCents)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatDate(item.date)}
                      </p>
                    </div>
                    <Button asChild variant="outline" size="sm">
                      <Link href={item.href}>查看</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
