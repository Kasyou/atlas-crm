import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { Package, Plus, Search } from "lucide-react";

import { auth } from "@/auth";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { ProductActions } from "@/components/products/product-actions";
import { ProductDialog } from "@/components/products/product-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ROLE_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { firstParam, parsePage } from "@/lib/search-params";

export const dynamic = "force-dynamic";
export const metadata = { title: "产品管理" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 10;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const role = session.user.role;

  const params = await searchParams;
  const q = firstParam(params.q)?.trim() ?? "";
  const active = firstParam(params.active) ?? "";
  const page = parsePage(params.page);

  const where: Prisma.ProductWhereInput = {};
  if (q) {
    where.OR = [
      { sku: { contains: q } },
      { name: { contains: q } },
      { model: { contains: q } },
    ];
  }
  if (active === "active") where.active = true;
  if (active === "inactive") where.active = false;

  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy: [{ active: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const isAdmin = role === "ADMIN";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${ROLE_LABELS[role] ?? role} · 基础信息`}
        title="产品管理"
        description="产品是报价和订单明细的基础，默认单价可被单据覆盖。"
        actions={
          isAdmin ? (
            <ProductDialog
              mode="create"
              trigger={
                <Button>
                  <Plus className="h-4 w-4" />
                  新增产品
                </Button>
              }
            />
          ) : null
        }
      />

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
                placeholder="搜索编号 / 名称 / 型号"
                className="w-64 pl-8"
              />
            </div>
            <NativeSelect name="active" defaultValue={active} className="w-28">
              <option value="">全部状态</option>
              <option value="active">启用</option>
              <option value="inactive">停用</option>
            </NativeSelect>
            <Button type="submit" variant="outline" size="sm">
              筛选
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/products">重置</Link>
            </Button>
          </form>

          {products.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={Package}
                title="没有找到产品"
                description="换一个筛选条件，或者新增一个产品。"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                    <th className="px-4 py-2.5 font-medium">编号</th>
                    <th className="px-4 py-2.5 font-medium">产品</th>
                    <th className="px-4 py-2.5 font-medium">型号</th>
                    <th className="px-4 py-2.5 font-medium">单位</th>
                    <th className="px-4 py-2.5 text-right font-medium">默认单价</th>
                    <th className="px-4 py-2.5 font-medium">状态</th>
                    <th className="px-4 py-2.5 text-right font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {products.map((product) => (
                    <tr key={product.id} className="align-middle">
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">
                        {product.sku}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {product.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {product.model || "-"}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{product.unit}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-800">
                        {formatCents(product.defaultPriceCents)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={product.active ? "success" : "secondary"}>
                          {product.active ? "启用" : "停用"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isAdmin ? (
                          <ProductActions product={product} />
                        ) : (
                          <span className="text-xs text-slate-400">只读</span>
                        )}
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
            basePath="/products"
            searchParams={params}
          />
        </CardContent>
      </Card>
    </div>
  );
}
