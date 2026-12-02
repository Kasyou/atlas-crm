import { Badge } from "@/components/ui/badge";
import {
  CUSTOMER_STATUS_LABELS,
  EXPENSE_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  QUOTE_STATUS_LABELS,
  RECEIVABLE_STATUS_LABELS,
} from "@/lib/constants";

type StatusKind = "quote" | "order" | "receivable" | "expense" | "customer";

const LABELS: Record<StatusKind, Record<string, string>> = {
  quote: QUOTE_STATUS_LABELS,
  order: ORDER_STATUS_LABELS,
  receivable: RECEIVABLE_STATUS_LABELS,
  expense: EXPENSE_STATUS_LABELS,
  customer: CUSTOMER_STATUS_LABELS,
};

const VARIANTS: Record<StatusKind, Record<string, "default" | "secondary" | "success" | "warning" | "danger" | "outline">> = {
  quote: {
    DRAFT: "secondary",
    PENDING: "warning",
    APPROVED: "success",
    REJECTED: "danger",
    CONVERTED: "default",
  },
  order: {
    PENDING: "warning",
    APPROVED: "success",
    REJECTED: "danger",
  },
  receivable: {
    PENDING: "warning",
    PARTIAL: "default",
    PAID: "success",
  },
  expense: {
    DRAFT: "secondary",
    PENDING: "warning",
    APPROVED: "success",
    REJECTED: "danger",
    PAID: "default",
  },
  customer: {
    LEAD: "warning",
    ACTIVE: "success",
    INACTIVE: "secondary",
  },
};

export function StatusBadge({
  kind,
  status,
}: {
  kind: StatusKind;
  status: string;
}) {
  return (
    <Badge variant={VARIANTS[kind][status] ?? "outline"}>
      {LABELS[kind][status] ?? status}
    </Badge>
  );
}
