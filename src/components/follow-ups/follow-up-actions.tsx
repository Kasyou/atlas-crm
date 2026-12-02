"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";

import { ActionButton } from "@/components/action-button";
import { Button } from "@/components/ui/button";
import {
  FollowUpDialog,
  type FollowUpCustomer,
  type FollowUpTarget,
} from "@/components/follow-ups/follow-up-dialog";
import { deleteFollowUp } from "@/server/follow-ups";

export function FollowUpActions({
  followUp,
  customers,
  canEdit,
}: {
  followUp: FollowUpTarget;
  customers: FollowUpCustomer[];
  canEdit: boolean;
}) {
  const [editOpen, setEditOpen] = useState(false);

  if (!canEdit) return null;

  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setEditOpen(true)}
      >
        <Pencil className="h-3.5 w-3.5" />
        编辑
      </Button>
      <ActionButton
        action={() => deleteFollowUp(followUp.id)}
        label="删除"
        confirmText="删除后无法恢复，确认删除这条跟进记录？"
        variant="ghost"
        icon={<Trash2 className="h-3.5 w-3.5" />}
      />
      <FollowUpDialog
        mode="edit"
        customers={customers}
        followUp={followUp}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
    </div>
  );
}
