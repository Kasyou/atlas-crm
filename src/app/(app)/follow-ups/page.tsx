import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { MessageSquare, Plus, Search } from "lucide-react";

import { auth } from "@/auth";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { FollowUpActions } from "@/components/follow-ups/follow-up-actions";
import {
  FollowUpDialog,
  type FollowUpCustomer,
} from "@/components/follow-ups/follow-up-dialog";
import { TabLinks } from "@/components/tab-links";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { FOLLOW_UP_METHODS, ROLE_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { firstParam, parsePage } from "@/lib/search-params";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "跟进记录" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 10;

export default async function FollowUpsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id: userId, role } = session.user;

  const params = await searchParams;
  const rawTab = firstParam(params.tab);
  const tab = rawTab === "mine" ? "mine" : "all";
  const q = firstParam(params.q)?.trim() ?? "";
  const method = firstParam(params.method) ?? "";
  const page = parsePage(params.page);

  const where: Prisma.FollowUpWhereInput = {};
  if (role === "SALES") {
    if (tab === "mine") where.userId = userId;
    else where.customer = { ownerId: userId };
  }
  if (q) {
    where.OR = [
      { content: { contains: q } },
      { customer: { name: { contains: q } } },
    ];
  }
  if (method) where.method = method;

  const canCreate = role === "SALES" || role === "ADMIN";

  const [total, followUps, customers] = await Promise.all([
    db.followUp.count({ where }),
    db.followUp.findMany({
      where,
      orderBy: { followUpDate: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        customer: { select: { id: true, name: true } },
        user: { select: { id: true, name: true } },
      },
    }),
    canCreate
      ? db.customer.findMany({
          where:
            role === "SALES"
              ? { ownerId: userId, acceptedAt: { not: null } }
              : {},
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([] as FollowUpCustomer[]),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${ROLE_LABELS[role] ?? role} · 客户`}
        title="跟进记录"
        description="每次沟通都留下记录，下一次跟进更有上下文。"
        actions={
          canCreate && customers.length > 0 ? (
            <FollowUpDialog
              mode="create"
              customers={customers}
              trigger={
                <Button>
                  <Plus className="h-4 w-4" />
                  新增跟进
                </Button>
              }
            />
          ) : null
        }
      />

      <Card>
        <CardContent className="p-0">
          <div className="px-4 pt-3">
            <TabLinks
              tabs={[
                { value: "all", label: "全部跟进" },
                { value: "mine", label: "我的跟进" },
              ]}
              current={tab}
              basePath="/follow-ups"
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
                placeholder="搜索客户 / 跟进内容"
                className="w-64 pl-8"
              />
            </div>
            <NativeSelect name="method" defaultValue={method} className="w-28">
              <option value="">全部方式</option>
              {FOLLOW_UP_METHODS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </NativeSelect>
            <Button type="submit" variant="outline" size="sm">
              筛选
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/follow-ups?tab=${tab}`}>重置</Link>
            </Button>
          </form>

          {followUps.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={MessageSquare}
                title="还没有跟进记录"
                description="从客户详情或右上角新增一条跟进。"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                    <th className="px-4 py-2.5 font-medium">客户</th>
                    <th className="px-4 py-2.5 font-medium">方式</th>
                    <th className="px-4 py-2.5 font-medium">内容</th>
                    <th className="px-4 py-2.5 font-medium">跟进人</th>
                    <th className="px-4 py-2.5 font-medium">日期</th>
                    <th className="px-4 py-2.5 text-right font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {followUps.map((followUp) => (
                    <tr key={followUp.id} className="align-middle">
                      <td className="px-4 py-3">
                        <Link
                          href={`/customers/${followUp.customer.id}`}
                          className="font-medium text-slate-900 hover:text-blue-700"
                        >
                          {followUp.customer.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {followUp.method}
                      </td>
                      <td className="max-w-[420px] px-4 py-3 text-slate-600">
                        <p className="truncate">{followUp.content}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {followUp.user.name}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatDate(followUp.followUpDate)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <FollowUpActions
                          followUp={{
                            id: followUp.id,
                            customerId: followUp.customerId,
                            method: followUp.method,
                            content: followUp.content,
                            followUpDate: followUp.followUpDate,
                          }}
                          customers={customers}
                          canEdit={
                            role === "ADMIN" || followUp.userId === userId
                          }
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
            basePath="/follow-ups"
            searchParams={params}
          />
        </CardContent>
      </Card>
    </div>
  );
}
