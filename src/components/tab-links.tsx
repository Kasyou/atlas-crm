import Link from "next/link";

import { cn } from "@/lib/utils";

export type TabLink = {
  value: string;
  label: string;
};

export function TabLinks({
  tabs,
  current,
  basePath,
  className,
}: {
  tabs: TabLink[];
  current: string;
  basePath: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1 border-b border-slate-200",
        className,
      )}
    >
      {tabs.map((tab) => {
        const active = tab.value === current;
        return (
          <Link
            key={tab.value}
            href={`${basePath}?tab=${tab.value}`}
            className={cn(
              "-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
