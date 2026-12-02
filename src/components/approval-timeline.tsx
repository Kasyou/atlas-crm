import { formatDateTime } from "@/lib/utils";

const ACTION_LABELS: Record<string, string> = {
  SUBMIT: "提交审核",
  APPROVE: "审批通过",
  REJECT: "审批驳回",
  CONVERT: "转为订单",
  PAY: "付款",
};

const ACTION_COLORS: Record<string, string> = {
  SUBMIT: "bg-blue-500 ring-blue-50",
  APPROVE: "bg-emerald-500 ring-emerald-50",
  REJECT: "bg-rose-500 ring-rose-50",
  CONVERT: "bg-violet-500 ring-violet-50",
  PAY: "bg-amber-500 ring-amber-50",
};

export function ApprovalTimeline({
  events,
}: {
  events: Array<{
    id: string;
    action: string;
    comment: string | null;
    createdAt: Date;
    actor: { name: string };
  }>;
}) {
  if (events.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-slate-400">
        暂无审批记录
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {events.map((event, index) => (
        <div key={event.id} className="relative flex gap-3">
          <div className="flex flex-col items-center">
            <span
              className={`mt-1 h-2.5 w-2.5 rounded-full ring-4 ${
                ACTION_COLORS[event.action] ?? "bg-slate-400 ring-slate-50"
              }`}
            />
            {index < events.length - 1 ? (
              <span className="mt-1 w-px flex-1 bg-slate-200" />
            ) : null}
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-slate-800">
                {ACTION_LABELS[event.action] ?? event.action}
              </span>
              <span className="text-xs text-slate-400">
                {formatDateTime(event.createdAt)}
              </span>
              <span className="text-xs text-slate-400">· {event.actor.name}</span>
            </div>
            {event.comment ? (
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {event.comment}
              </p>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
