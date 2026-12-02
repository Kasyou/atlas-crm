"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button, type ButtonProps } from "@/components/ui/button";
import type { ActionResult } from "@/server/action-result";

export function ActionButton({
  action,
  label,
  pendingLabel,
  confirmText,
  variant = "outline",
  size = "sm",
  icon,
}: {
  action: () => Promise<ActionResult>;
  label: string;
  pendingLabel?: string;
  confirmText?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  icon?: React.ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={pending}
      onClick={() => {
        if (confirmText && !window.confirm(confirmText)) return;
        startTransition(async () => {
          const result = await action();
          if (result.ok) {
            toast.success("操作成功");
            router.refresh();
          } else {
            toast.error(result.error);
          }
        });
      }}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {pending ? (pendingLabel ?? "处理中…") : label}
    </Button>
  );
}
