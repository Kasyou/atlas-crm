"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, MoreHorizontal } from "lucide-react";

import { ApprovalDialog } from "@/components/approval-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function OrderActions({
  order,
  canApprove,
}: {
  order: { id: string; status: string };
  canApprove: boolean;
}) {
  const [approvalOpen, setApprovalOpen] = useState(false);

  if (!canApprove) {
    return (
      <Button asChild variant="ghost" size="sm">
        <Link href={`/orders/${order.id}`}>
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
          <Button variant="ghost" size="icon" aria-label="订单操作">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel>订单操作</DropdownMenuLabel>
          <DropdownMenuItem asChild>
            <Link href={`/orders/${order.id}`}>
              <ArrowUpRight className="h-4 w-4" />
              查看详情
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setApprovalOpen(true)}>
            <Check className="h-4 w-4 text-emerald-600" />
            审批订单
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ApprovalDialog
        kind="order"
        id={order.id}
        open={approvalOpen}
        onOpenChange={setApprovalOpen}
      />
    </>
  );
}
