import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { signOut } from "@/lib/app";
import { ThemeToggle } from "@/components/ThemeToggle";
import { bioInfo, lockApp } from "@/lib/biometric";
type Stage = "member" | "servant" | "admin";
const STAGE: Record<Stage, { label: string; cls: string; badge: string }> = {
  member: { label: "🦁 مرحلة المخدومين", cls: "stage-member", badge: "bg-primary text-primary-foreground" },
  servant: { label: "📘 مرحلة الخدام", cls: "stage-servant", badge: "bg-sky text-primary-foreground" },
  admin: { label: "🛡️ مرحلة المشرفين", cls: "stage-admin", badge: "bg-secondary text-secondary-foreground" },
};

export function AppHeader({ name, avatar, photo, isAdmin, stage = "member", children }: { name?: string; avatar?: string; photo?: string | null; isAdmin?: boolean; stage?: Stage; children?: ReactNode }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const s = STAGE[stage];
  return (
    <div className={s.cls}>
      <div className="stage-bar h-1.5 w-full" />
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <div className="flex items-center gap-2">
          <span className="font-display text-2xl font-extrabold">أبطال <span className="text-primary">الإيمان</span></span>
          <span className={`float-in rounded-full px-2.5 py-0.5 text-xs font-bold ${s.badge}`}>{s.label}</span>
        </div>
        {/* المجموعة دي مابتلفش لسطر جديد: كل زرار shrink-0، والاسم بس هو اللي بيتقصّ */}
        <div className="flex min-w-0 flex-nowrap items-center gap-1.5 sm:gap-2">
          {children}
          {(isAdmin || stage === "servant") && (
            <nav className="flex shrink-0 gap-1 text-xs font-bold">
              {stage !== "member" && <Link to="/home" className="whitespace-nowrap rounded-xl bg-primary px-2 py-1.5 text-primary-foreground">المخدومين 👁️</Link>}
              {stage !== "servant" && <Link to="/servant" className="whitespace-nowrap rounded-xl bg-sky px-2 py-1.5 text-primary-foreground">الخدام</Link>}
              {isAdmin && stage !== "admin" && <Link to="/admin" className="whitespace-nowrap rounded-xl bg-secondary px-2 py-1.5 text-secondary-foreground">المشرف</Link>}
            </nav>
          )}
          <span className="inline-flex min-w-0 max-w-[4.5rem] items-center gap-1 text-sm text-muted-foreground sm:max-w-[10rem]">
            {photo ? <img src={photo} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" /> : <span className="shrink-0">{avatar}</span>} <span className="truncate">{name}</span>
          </span>
          <ThemeToggle />
          <button
                                    onClick={async () => { if (bioInfo()) { lockApp(location.pathname); navigate({ to: "/auth", replace: true }); return; } await signOut(qc); navigate({ to: "/auth", replace: true }); }}
            className="shrink-0 whitespace-nowrap rounded-xl border-2 border-border px-2.5 py-1.5 text-xs font-bold hover:bg-muted sm:px-3 sm:py-2 sm:text-sm"
          >خروج</button>
        </div>
      </header>
    </div>
  );
}
