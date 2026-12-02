import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { ClipboardCheck, Plus, Search } from "lucide-react";

import { auth } from "@/auth";
import { ExpenseActions } from "@/components/finance/expense-actions";
import { ExpenseDialog } from "@/components/finance/expense-dialog";
import { FinanceNav } from "@/components/finance/finance-nav";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { StatusBadge } from "@/components/status-badge";
import { TabLinks } from "@/components/tab-links";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  EXPENSE_TYPE_LABELS,
  ROLE_LABELS,
} from "@/lib/constants";
import { db } from "@/lib/db";
import { canApproveExpense } from "@/lib/expense-access";
import { formatCents } from "@/lib/money";
import { firstParam, parsePage } from "@/lib/search-params";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "报销审批" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 10;

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id: userId, role } = session.user;
  const isSales = role === "SALES";
  const isFinance = role === "FINANCE" || role === "ADMIN";

  const params = await searchParams;
  const rawTab = firstParam(params.tab);
  const tabs = isSales
    ? [
        { value: "mine", label: "我的报销" },
        { value: "pending", label: "待审批" },
      ]
    : [
        { value: "all", label: "全部报销" },
        { value: "pending", label: "待审批" },
      ];
  const tab = tabs.some((item) => item.value === rawTab)
    ? (rawTab as string)
    : tabs[0].value;

  const q = firstParam(params.q)?.trim() ?? "";
  const page = parsePage(params.page);

  const where: Prisma.ExpenseWhereInput = {};
  if (isSales) where.applicantId = userId;
  if (tab === "pending") where.status = "PENDING";
  if (q) {
    where.OR = [
      { expenseNo: { contains: q } },
      { description: { contains: q } },
      { applicant: { name: { contains: q } } },
    ];
  }

  const [total, expenses] = await Promise.all([
    db.expense.count({ where }),
    db.expense.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        applicant: { select: { name: true } },
        approver: { select: { name: true } },
      },
    }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${ROLE_LABELS[role] ?? role} · 财务`}
        title="报销审批"
        description="提交报销、财务审批、付款归档，一条流程走完。"
        actions={
          <ExpenseDialog
            trigger={
              <Button>
                <Plus className="h-4 w-4" />
                新增报销
              </Button>
            }
          />
        }
      />

      {isFinance ? <FinanceNav /> : null}

      <Card>
        <CardContent className="p-0">
          <div className="px-4 pt-3">
            <TabLinks
              tabs={tabs}
              current={tab}
              basePath="/finance/expenses"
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
                placeholder="搜索报销单 / 说明 / 申请人"
                className="w-72 pl-8"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              筛选
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/finance/expenses?tab=${tab}`}>重置</Link>
            </Button>
          </form>

          {expenses.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={ClipboardCheck}
                title="没有报销记录"
                description="点击右上角新增一笔报销申请。"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                    <th className="px-4 py-2.5 font-medium">报销单</th>
                    <th className="px-4 py-2.5 font-medium">类型</th>
                    <th className="px-4 py-2.5 text-right font-medium">金额</th>
                    <th className="px-4 py-2.5 font-medium">申请人</th>
                    <th className="px-4 py-2.5 font-medium">状态</th>
                    <th className="px-4 py-2.5 font-medium">发生日期</th>
                    <th className="px-4 py-2.5 text-right font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {expenses.map((expense) => (
                    <tr key={expense.id} className="align-middle">
                      <td className="px-4 py-3">
                        <Link
                          href={`/finance/expenses/${expense.id}`}
                          className="font-medium text-slate-900 hover:text-blue-700"
                        >
                          {expense.description || "报销申请"}
                        </Link>
                        <p className="text-xs text-slate-400">
                          {expense.expenseNo}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {EXPENSE_TYPE_LABELS[expense.type] ?? expense.type}
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-800">
                        {formatCents(expense.amountCents)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {expense.applicant.name}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          kind="expense"
                          status={expense.status}
                        />
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatDate(expense.expenseDate)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ExpenseActions
                          expense={expense}
                          canApprove={canApproveExpense(role)}
                          canPay={canApproveExpense(role)}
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
            basePath="/finance/expenses"
            searchParams={params}
          />
        </CardContent>
      </Card>
    </div>
  );
}
