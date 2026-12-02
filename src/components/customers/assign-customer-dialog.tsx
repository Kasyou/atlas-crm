"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import type { SalesUser } from "@/components/customers/customer-dialog";
import { assignCustomer } from "@/server/customers";

export function AssignCustomerDialog({
  customerId,
  currentOwnerId,
  salesUsers,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  customerId: string;
  currentOwnerId?: string | null;
  salesUsers: SalesUser[];
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const [ownerId, setOwnerId] = useState(currentOwnerId ?? "");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  useEffect(() => {
    if (open) {
      setOwnerId(currentOwnerId ?? "");
      setError(null);
    }
  }, [open, currentOwnerId]);

  function submit() {
    if (!ownerId) {
      setError("请选择销售");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await assignCustomer({ customerId, ownerId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("客户已分配，等待销售接收");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle>分配客户</DialogTitle>
          <DialogDescription>
            选择一名销售作为负责人。分配后客户进入销售的“待接收”列表。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="assign-owner">销售负责人</Label>
          <NativeSelect
            id="assign-owner"
            value={ownerId}
            onChange={(event) => setOwnerId(event.target.value)}
          >
            <option value="">请选择销售</option>
            {salesUsers.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </NativeSelect>
          {error ? <p className="text-xs text-rose-600">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            取消
          </Button>
          <Button type="button" onClick={submit} disabled={pending}>
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            确认分配
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
