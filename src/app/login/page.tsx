import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { LoginForm } from "./login-form";

export const metadata = { title: "登录" };

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <main className="grid min-h-screen bg-slate-50 lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-slate-950 px-12 py-10 text-white lg:flex lg:flex-col">
        <div className="absolute -left-24 top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -right-20 bottom-10 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500 text-lg font-bold">
            A
          </div>
          <div>
            <p className="text-base font-semibold tracking-tight">Atlas CRM</p>
            <p className="text-xs text-slate-400">Sales & Finance Workspace</p>
          </div>
        </div>

        <div className="relative z-10 mt-24 max-w-xl">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">
            One pipeline, one source of truth
          </p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-balance">
            把客户、报价、订单和回款，
            <br />
            放在同一条线上。
          </h1>
          <p className="mt-5 max-w-md text-sm leading-7 text-slate-300">
            销售跟进客户、创建报价；财务审核价格、登记回款与开票。
            每一步都有状态、有权限、有记录。
          </p>
        </div>

        <div className="relative z-10 mt-auto grid max-w-lg gap-3 text-sm text-slate-300">
          {[
            ["客户到回款的完整闭环", "客户分配、跟进、报价、订单、应收、收款、开票"],
            ["三角色权限边界", "管理员、销售、财务各看各的数据，各做各的动作"],
            ["可追溯的审批记录", "提交、通过、驳回都留痕，金额和状态由服务端校验"],
          ].map(([title, desc]) => (
            <div key={title} className="flex gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
              <div>
                <p className="font-medium text-white">{title}</p>
                <p className="mt-0.5 text-xs leading-5 text-slate-400">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="relative z-10 mt-10 text-xs text-slate-500">
          Portfolio project · 非商用演示系统
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
              A
            </div>
            <div>
              <p className="font-semibold text-slate-900">Atlas CRM</p>
              <p className="text-xs text-slate-500">销售与财务工作台</p>
            </div>
          </div>

          <div className="mb-7">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              登录工作台
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              使用演示账号，或输入你自己的账号。
            </p>
          </div>

          <LoginForm />
        </div>
      </section>
    </main>
  );
}
