"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  acceptCustomer,
  convertCustomer,
  rejectCustomer,
} from "@/server/customers";

export function CustomerStatusActions({
  customerId,
  canAccept,
  canConvert,
}: {
  customerId: string;
  canAccept: boolean;
  canConvert: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(
    action: () => Promise<{ ok: boolean; error?: string }>,
    confirmText: string,
  ) {
    if (!window.confirm(confirmText)) return;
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

  if (!canAccept && !canConvert) return null;

  return (
    <>
      {canAccept ? (
        <>
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={() =>
              run(
                () => acceptCustomer(customerId),
                "确认接收这个客户？",
              )
            }
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            接收
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() =>
              run(
                () => rejectCustomer(customerId),
                "拒绝后客户会回到待分配列表，确认？",
              )
            }
          >
            <X className="h-4 w-4" />
            拒绝
          </Button>
        </>
      ) : null}
      {canConvert ? (
        <Button
          type="button"
          size="sm"
          disabled={pending}
          onClick={() =>
            run(
              () => convertCustomer(customerId),
              "确认把潜在客户转为正式客户？",
            )
          }
        >
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ArrowUpRight className="h-4 w-4" />
          )}
          转为正式客户
        </Button>
      ) : null}
    </>
  );
}
