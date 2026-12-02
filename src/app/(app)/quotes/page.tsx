import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { FileText, Plus, Search } from "lucide-react";

import { auth } from "@/auth";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { QuoteActions } from "@/components/quotes/quote-actions";
import { QuoteDialog } from "@/components/quotes/quote-dialog";
import { StatusBadge } from "@/components/status-badge";
import { TabLinks } from "@/components/tab-links";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { ROLE_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import {
  canApproveQuote,
  canConvertQuote,
  canDeleteQuote,
  canEditQuote,
} from "@/lib/sales-access";
import { firstParam, parsePage } from "@/lib/search-params";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "报价管理" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 10;

export default async function QuotesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id: userId, role } = session.user;
  const isSales = role === "SALES";
  const canCreate = role !== "FINANCE";

  const params = await searchParams;
  const rawTab = firstParam(params.tab);
  const tabs = [
    { value: "all", label: "全部报价" },
    { value: "pending", label: "待审报价" },
    { value: "mine", label: "我的报价" },
  ];
  const tab = tabs.some((item) => item.value === rawTab)
    ? (rawTab as string)
    : isSales
      ? "mine"
      : "all";

  const q = firstParam(params.q)?.trim() ?? "";
  const page = parsePage(params.page);

  const where: Prisma.QuoteWhereInput = {};
  if (isSales) where.ownerId = userId;
  if (tab === "pending") where.status = "PENDING";
  if (tab === "mine") where.ownerId = userId;
  if (q) {
    where.OR = [
      { quoteNo: { contains: q } },
      { name: { contains: q } },
      { customer: { name: { contains: q } } },
    ];
  }

  const [total, quotes, customers, products] = await Promise.all([
    db.quote.count({ where }),
    db.quote.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        customer: { select: { id: true, name: true } },
        owner: { select: { id: true, name: true } },
      },
    }),
    canCreate
      ? db.customer.findMany({
          where: isSales
            ? { ownerId: userId, acceptedAt: { not: null } }
            : {},
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    canCreate
      ? db.product.findMany({
          select: {
            id: true,
            name: true,
            unit: true,
            defaultPriceCents: true,
            active: true,
          },
          orderBy: [{ active: "desc" }, { name: "asc" }],
        })
      : Promise.resolve([]),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${ROLE_LABELS[role] ?? role} · 销售`}
        title="报价管理"
        description="创建报价、提交审核，通过后转为订单。"
        actions={
          canCreate && customers.length > 0 && products.length > 0 ? (
            <QuoteDialog
              mode="create"
              customers={customers}
              products={products}
              trigger={
                <Button>
                  <Plus className="h-4 w-4" />
                  新增报价
                </Button>
              }
            />
          ) : null
        }
      />

      <Card>
        <CardContent className="p-0">
          <div className="px-4 pt-3">
            <TabLinks tabs={tabs} current={tab} basePath="/quotes" />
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
                placeholder="搜索报价单 / 客户"
                className="w-64 pl-8"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              筛选
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/quotes?tab=${tab}`}>重置</Link>
            </Button>
          </form>

          {quotes.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={FileText}
                title="没有找到报价"
                description="换一个筛选条件，或者新建一份报价。"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                    <th className="px-4 py-2.5 font-medium">报价单</th>
                    <th className="px-4 py-2.5 font-medium">客户</th>
                    <th className="px-4 py-2.5 text-right font-medium">金额</th>
                    <th className="px-4 py-2.5 font-medium">状态</th>
                    <th className="px-4 py-2.5 font-medium">负责人</th>
                    <th className="px-4 py-2.5 font-medium">更新</th>
                    <th className="px-4 py-2.5 text-right font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {quotes.map((quote) => (
                    <tr key={quote.id} className="align-middle">
                      <td className="px-4 py-3">
                        <Link
                          href={`/quotes/${quote.id}`}
                          className="font-medium text-slate-900 hover:text-blue-700"
                        >
                          {quote.name}
                        </Link>
                        <p className="text-xs text-slate-400">{quote.quoteNo}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {quote.customer.name}
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-800">
                        {formatCents(quote.totalCents)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge kind="quote" status={quote.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {quote.owner.name}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatDate(quote.updatedAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <QuoteActions
                          quote={quote}
                          canEdit={canEditQuote(role, userId, quote)}
                          canApprove={
                            canApproveQuote(role) && quote.status === "PENDING"
                          }
                          canConvert={canConvertQuote(role, userId, quote)}
                          canDelete={canDeleteQuote(role, userId, quote)}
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
            basePath="/quotes"
            searchParams={params}
          />
        </CardContent>
      </Card>
    </div>
  );
}
