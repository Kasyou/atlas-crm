"use client";

import { useState } from "react";

import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

type AppUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export function AppShell({
  user,
  children,
}: {
  user: AppUser;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        user={user}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="lg:pl-64">
        <Topbar user={user} onMenu={() => setSidebarOpen(true)} />
        <main className="mx-auto w-full max-w-[1600px] p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
