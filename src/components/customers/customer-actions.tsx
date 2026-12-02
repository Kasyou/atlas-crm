"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  Loader2,
  MoreHorizontal,
  Pencil,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AssignCustomerDialog,
} from "@/components/customers/assign-customer-dialog";
import {
  CustomerDialog,
  type CustomerFormTarget,
  type SalesUser,
} from "@/components/customers/customer-dialog";
import {
  acceptCustomer,
  convertCustomer,
  rejectCustomer,
} from "@/server/customers";

export function CustomerActions({
  customer,
  canEdit,
  canAssign,
  canAccept,
  canConvert,
  salesUsers,
}: {
  customer: CustomerFormTarget;
  canEdit: boolean;
  canAssign: boolean;
  canAccept: boolean;
  canConvert: boolean;
  salesUsers: SalesUser[];
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function run(
    action: () => Promise<{ ok: boolean; error?: string }>,
    confirmText?: string,
  ) {
    if (confirmText && !window.confirm(confirmText)) return;
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        toast.success("操作成功");
        router.refresh();
      } else {
        toast.error(result.error ?? "操作失败");
      }
    });
  }

  const hasMenu = canEdit || canAssign || canAccept || canConvert;

  if (!hasMenu) {
    return (
      <Button asChild variant="ghost" size="sm">
        <Link href={`/customers/${customer.id}`}>
          查看
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </Button>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="客户操作">
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MoreHorizontal className="h-4 w-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel>客户操作</DropdownMenuLabel>
          <DropdownMenuItem asChild>
            <Link href={`/customers/${customer.id}`}>
              <ArrowUpRight className="h-4 w-4" />
              查看详情
            </Link>
          </DropdownMenuItem>
          {canEdit ? (
            <DropdownMenuItem onSelect={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" />
              编辑资料
            </DropdownMenuItem>
          ) : null}
          {canAssign ? (
            <DropdownMenuItem onSelect={() => setAssignOpen(true)}>
              <UserPlus className="h-4 w-4" />
              分配销售
            </DropdownMenuItem>
          ) : null}
          {canAccept || canConvert ? <DropdownMenuSeparator /> : null}
          {canAccept ? (
            <>
              <DropdownMenuItem
                onSelect={() =>
                  run(() => acceptCustomer(customer.id), "确认接收这个客户？")
                }
              >
                <Check className="h-4 w-4 text-emerald-600" />
                接收客户
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-rose-600 focus:bg-rose-50 focus:text-rose-700"
                onSelect={() =>
                  run(
                    () => rejectCustomer(customer.id),
                    "拒绝后客户会回到待分配列表，确认？",
                  )
                }
              >
                <X className="h-4 w-4" />
                拒绝接收
              </DropdownMenuItem>
            </>
          ) : null}
          {canConvert ? (
            <DropdownMenuItem
              onSelect={() =>
                run(
                  () => convertCustomer(customer.id),
                  "确认把潜在客户转为正式客户？",
                )
              }
            >
              <ArrowUpRight className="h-4 w-4 text-blue-600" />
              转为正式客户
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <CustomerDialog
        mode="edit"
        customer={customer}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      {canAssign ? (
        <AssignCustomerDialog
          customerId={customer.id}
          currentOwnerId={customer.ownerId}
          salesUsers={salesUsers}
          open={assignOpen}
          onOpenChange={setAssignOpen}
        />
      ) : null}
    </>
  );
}
