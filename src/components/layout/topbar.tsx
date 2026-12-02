"use client";

import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { ChevronDown, LogOut, Menu, UserRound } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABELS } from "@/lib/constants";
import { initials, pageTitleFromPath } from "@/lib/utils";

type TopbarUser = {
  name: string;
  email: string;
  role: string;
};

export function Topbar({
  user,
  onMenu,
}: {
  user: TopbarUser;
  onMenu: () => void;
}) {
  const pathname = usePathname();
  const title = pageTitleFromPath(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-6">
      <button
        type="button"
        onClick={onMenu}
        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        aria-label="打开菜单"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Atlas CRM</span>
          <span>/</span>
          <span className="truncate">{title}</span>
        </div>
        <h1 className="truncate text-base font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Badge variant="outline" className="hidden border-blue-100 bg-blue-50 text-blue-700 sm:inline-flex">
          演示环境
        </Badge>

        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-500/30">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-slate-900 text-xs text-white">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden text-left sm:block">
              <p className="text-sm font-medium leading-4 text-slate-900">
                {user.name}
              </p>
              <p className="text-[11px] leading-4 text-slate-500">
                {ROLE_LABELS[user.role] ?? user.role}
              </p>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p className="text-sm font-medium text-slate-900">{user.name}</p>
              <p className="mt-0.5 truncate text-xs font-normal text-slate-500">
                {user.email}
              </p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled>
              <UserRound className="h-4 w-4" />
              个人资料（后续开放）
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-rose-600 focus:bg-rose-50 focus:text-rose-700"
              onSelect={() => {
                void signOut({ redirectTo: "/login" });
              }}
            >
              <LogOut className="h-4 w-4" />
              退出登录
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
