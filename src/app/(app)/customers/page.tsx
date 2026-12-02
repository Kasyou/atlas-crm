import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { Plus, Search, Users } from "lucide-react";

import { auth } from "@/auth";
import { CustomerActions } from "@/components/customers/customer-actions";
import {
  CustomerDialog,
  type SalesUser,
} from "@/components/customers/customer-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { StatusBadge } from "@/components/status-badge";
import { TabLinks } from "@/components/tab-links";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
  CUSTOMER_STATUS_LABELS,
  CUSTOMER_TYPE_LABELS,
  ROLE_LABELS,
} from "@/lib/constants";
import {
  canAcceptCustomer,
  canConvertCustomer,
  canEditCustomer,
} from "@/lib/customer-access";
import { db } from "@/lib/db";
import { firstParam, parsePage } from "@/lib/search-params";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "客户管理" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PAGE_SIZE = 10;

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id: userId, role } = session.user;

  const params = await searchParams;
  const rawTab = firstParam(params.tab);
  const isSales = role === "SALES";
  const tabs = isSales
    ? [
        { value: "mine", label: "我的客户" },
        { value: "pending", label: "待接收" },
        { value: "unassigned", label: "待分配" },
      ]
    : [
        { value: "all", label: "全部客户" },
        { value: "pending", label: "待接收" },
        { value: "unassigned", label: "待分配" },
      ];
  const tab = tabs.some((item) => item.value === rawTab)
    ? (rawTab as string)
    : tabs[0].value;

  const q = firstParam(params.q)?.trim() ?? "";
  const type = firstParam(params.type) ?? "";
  const status = firstParam(params.status) ?? "";
  const owner = firstParam(params.owner) ?? "";
  const page = parsePage(params.page);

  const where: Prisma.CustomerWhereInput = {};

  if (isSales) {
    if (tab === "pending") {
      where.ownerId = userId;
      where.acceptedAt = null;
    } else if (tab === "unassigned") {
      where.ownerId = null;
    } else {
      where.ownerId = userId;
      where.acceptedAt = { not: null };
    }
  } else {
    if (tab === "pending") {
      where.ownerId = { not: null };
      where.acceptedAt = null;
    } else if (tab === "unassigned") {
      where.ownerId = null;
    } else if (tab === "mine") {
      where.ownerId = userId;
    }
  }

  if (q) {
    where.OR = [{ name: { contains: q } }, { phone: { contains: q } }];
  }
  if (type === "A" || type === "B" || type === "C") where.type = type;
  if (status === "LEAD" || status === "ACTIVE" || status === "INACTIVE") {
    where.status = status;
  }
  if (owner && !isSales) where.ownerId = owner;

  const [total, customers, salesUsers] = await Promise.all([
    db.customer.count({ where }),
    db.customer.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        owner: { select: { id: true, name: true } },
        followUps: {
          take: 1,
          orderBy: { followUpDate: "desc" },
          select: { followUpDate: true },
        },
      },
    }),
    isSales
      ? Promise.resolve([] as SalesUser[])
      : db.user.findMany({
          where: { role: "SALES", active: true },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${ROLE_LABELS[role] ?? role} · 客户`}
        title="客户管理"
        description="分配、接收、跟进和转化，都在这里完成。"
        actions={
          role !== "FINANCE" ? (
            <CustomerDialog
              mode="create"
              salesUsers={salesUsers}
              trigger={
                <Button>
                  <Plus className="h-4 w-4" />
                  新增客户
                </Button>
              }
            />
          ) : null
        }
      />

      <Card>
        <CardContent className="p-0">
          <div className="px-4 pt-3">
            <TabLinks tabs={tabs} current={tab} basePath="/customers" />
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
                placeholder="搜索客户名称 / 电话"
                className="w-56 pl-8"
              />
            </div>
            <NativeSelect name="type" defaultValue={type} className="w-28">
              <option value="">全部类型</option>
              {Object.entries(CUSTOMER_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect name="status" defaultValue={status} className="w-32">
              <option value="">全部状态</option>
              {Object.entries(CUSTOMER_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
            {!isSales ? (
              <NativeSelect name="owner" defaultValue={owner} className="w-36">
                <option value="">全部负责人</option>
                {salesUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </NativeSelect>
            ) : null}
            <Button type="submit" variant="outline" size="sm">
              筛选
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/customers?tab=${tab}`}>重置</Link>
            </Button>
          </form>

          {customers.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={Users}
                title="没有找到客户"
                description="换一个筛选条件，或者新建一个客户。"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                    <th className="px-4 py-2.5 font-medium">客户</th>
                    <th className="px-4 py-2.5 font-medium">联系电话</th>
                    <th className="px-4 py-2.5 font-medium">类型</th>
                    <th className="px-4 py-2.5 font-medium">状态</th>
                    <th className="px-4 py-2.5 font-medium">负责人</th>
                    <th className="px-4 py-2.5 font-medium">最近跟进</th>
                    <th className="px-4 py-2.5 text-right font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {customers.map((customer) => {
                    const pendingAccept =
                      customer.ownerId !== null && customer.acceptedAt === null;
                    return (
                      <tr key={customer.id} className="align-middle">
                        <td className="px-4 py-3">
                          <Link
                            href={`/customers/${customer.id}`}
                            className="font-medium text-slate-900 hover:text-blue-700"
                          >
                            {customer.name}
                          </Link>
                          <p className="mt-0.5 max-w-[260px] truncate text-xs text-slate-400">
                            {customer.remark || "暂无备注"}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {customer.phone}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {CUSTOMER_TYPE_LABELS[customer.type] ?? customer.type}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge
                              kind="customer"
                              status={customer.status}
                            />
                            {pendingAccept ? (
                              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                                待接收
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {customer.owner?.name ?? "待分配"}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {formatDate(customer.followUps[0]?.followUpDate)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <CustomerActions
                            customer={{
                              id: customer.id,
                              name: customer.name,
                              phone: customer.phone,
                              type: customer.type,
                              remark: customer.remark,
                              ownerId: customer.ownerId,
                            }}
                            canEdit={canEditCustomer(
                              role,
                              userId,
                              customer,
                            )}
                            canAssign={role === "ADMIN"}
                            canAccept={canAcceptCustomer(
                              role,
                              userId,
                              customer,
                            )}
                            canConvert={canConvertCustomer(
                              role,
                              userId,
                              customer,
                            )}
                            salesUsers={salesUsers}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            basePath="/customers"
            searchParams={params}
          />
        </CardContent>
      </Card>
    </div>
  );
}
