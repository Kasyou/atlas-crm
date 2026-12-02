import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";

import { auth } from "@/auth";
import { ApprovalDialog } from "@/components/approval-dialog";
import { ApprovalTimeline } from "@/components/approval-timeline";
import { PayExpenseButton } from "@/components/finance/pay-expense-button";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  EXPENSE_TYPE_LABELS,
  ROLE_LABELS,
} from "@/lib/constants";
import { db } from "@/lib/db";
import { canApproveExpense, canViewExpense } from "@/lib/expense-access";
import { formatCents } from "@/lib/money";
import { formatDate, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ExpenseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id: userId, role } = session.user;
  const { id } = await params;

  const expense = await db.expense.findUnique({
    where: { id },
    include: {
      applicant: { select: { name: true } },
      approver: { select: { name: true } },
    },
  });

  if (!expense || !canViewExpense(role, userId, expense)) {
    notFound();
  }

  const events = await db.approvalEvent.findMany({
    where: { entityType: "EXPENSE", entityId: expense.id },
    orderBy: { createdAt: "asc" },
    include: { actor: { select: { name: true } } },
  });

  const canApprove = canApproveExpense(role);

  return (
    <div className="space-y-5">
      <Link
        href="/finance/expenses"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        返回报销列表
      </Link>

      <PageHeader
        eyebrow={`${ROLE_LABELS[role] ?? role} · 报销详情`}
        title={expense.description || "报销申请"}
        description={`${expense.expenseNo} · ${expense.applicant.name} · ${formatDate(expense.expenseDate)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canApprove && expense.status === "PENDING" ? (
              <ApprovalDialog
                kind="expense"
                id={expense.id}
                trigger={
                  <Button variant="outline">
                    <Check className="h-4 w-4" />
                    审批
                  </Button>
                }
              />
            ) : null}
            {canApprove && expense.status === "APPROVED" ? (
              <PayExpenseButton expenseId={expense.id} />
            ) : null}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">报销信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <Info
                label="状态"
                value={<StatusBadge kind="expense" status={expense.status} />}
              />
              <Info
                label="报销类型"
                value={EXPENSE_TYPE_LABELS[expense.type] ?? expense.type}
              />
              <Info
                label="报销金额"
                value={
                  <span className="font-semibold text-slate-900">
                    {formatCents(expense.amountCents)}
                  </span>
                }
              />
              <Info label="申请人" value={expense.applicant.name} />
              <Info label="审批人" value={expense.approver?.name ?? "-"} />
              <Info label="发生日期" value={formatDate(expense.expenseDate)} />
              <Info
                label="创建时间"
                value={formatDateTime(expense.createdAt)}
              />
              <Info
                label="审批时间"
                value={
                  expense.approvedAt ? formatDateTime(expense.approvedAt) : "-"
                }
              />
              <Info
                label="付款时间"
                value={expense.paidAt ? formatDateTime(expense.paidAt) : "-"}
              />
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs text-slate-400">事由说明</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {expense.description || "暂无说明"}
              </p>
            </div>

            {expense.attachmentUrl ? (
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-400">附件</p>
                <a
                  href={expense.attachmentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-sm text-blue-600 hover:underline"
                >
                  查看附件
                </a>
              </div>
            ) : null}

            {expense.rejectReason ? (
              <div className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">
                驳回原因：{expense.rejectReason}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">审批记录</CardTitle>
          </CardHeader>
          <CardContent>
            <ApprovalTimeline events={events} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm text-slate-700">{value}</p>
    </div>
  );
}
