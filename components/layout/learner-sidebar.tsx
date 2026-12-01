"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import {
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Compass,
  ExternalLink,
  FolderOpen,
  LayoutDashboard,
  Loader2,
  LogOut,
  ShieldCheck,
  Video,
  X,
} from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { Logo } from "@/components/layout/logo";
import { NavLink } from "@/components/layout/nav-link";
import type { SessionUser } from "@/lib/types";

function SignOutButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      title="Log out"
      aria-label="Log out"
      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-all hover:bg-red-500/10 hover:text-red-400 active:scale-95 disabled:opacity-50"
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin text-red-400" /> : <LogOut className="h-4 w-4" />}
    </button>
  );
}

const navItemClass =
  "group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-300 transition-all hover:bg-white/10 hover:text-white";
const activeItemClass =
  "bg-brand/25 text-white border border-purple-400/35 shadow-sm";

const upcomingModules = [
  { label: "Assignments & Tests", icon: ClipboardCheck },
  { label: "Certificates", icon: Award },
];

export function LearnerSidebar({
  user,
  unreadNotifications = 0,
  mobileOpen = false,
  onCloseMobile,
}: {
  user: SessionUser;
  unreadNotifications?: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}) {
  const initial = (user.full_name || user.email || "L").trim().charAt(0).toUpperCase();

  const content = (
    <div className="flex h-full flex-col bg-navy text-slate-200">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <div>
          <Logo tone="light" href="/dashboard" />
          <div className="mt-2 flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-200">
              Student Portal
            </span>
          </div>
        </div>
        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 py-5">
        <p className="mb-2.5 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Learning Workspace
        </p>
        <nav className="space-y-1.5" onClick={onCloseMobile}>
          <NavLink href="/dashboard" exact className={navItemClass} activeClassName={activeItemClass}>
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            <span>Overview</span>
          </NavLink>

          <NavLink href="/dashboard/courses" className={navItemClass} activeClassName={activeItemClass}>
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>My Courses</span>
          </NavLink>

          <NavLink href="/dashboard/live-classes" className={navItemClass} activeClassName={activeItemClass}>
            <Video className="h-4 w-4 shrink-0" />
            <span>Live Classes</span>
          </NavLink>

          <NavLink href="/dashboard/resources" className={navItemClass} activeClassName={activeItemClass}>
            <FolderOpen className="h-4 w-4 shrink-0" />
            <span>Resource Library</span>
          </NavLink>

          <NavLink href="/dashboard/schedule" className={navItemClass} activeClassName={activeItemClass}>
            <CalendarDays className="h-4 w-4 shrink-0" />
            <span className="flex-1">Schedule &amp; Alerts</span>
            {unreadNotifications > 0 ? (
              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                {unreadNotifications > 99 ? "99+" : unreadNotifications}
              </span>
            ) : null}
          </NavLink>
        </nav>

        <p className="mb-2.5 mt-7 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Upcoming Modules
        </p>
        <div className="space-y-1">
          {upcomingModules.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                aria-disabled="true"
                className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-slate-400/80"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0 text-slate-500" />
                  <span>{item.label}</span>
                </span>
                <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                  Soon
                </span>
              </div>
            );
          })}
        </div>

        <p className="mb-2.5 mt-7 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Explore
        </p>
        <nav className="space-y-1.5" onClick={onCloseMobile}>
          <Link href="/courses" className={navItemClass}>
            <Compass className="h-4 w-4 shrink-0 text-purple-300" />
            <span>Browse Catalog</span>
          </Link>
          <Link href="/" className={navItemClass}>
            <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
            <span>Storefront Home</span>
          </Link>
          {user.role === "admin" ? (
            <Link href="/admin" className={navItemClass}>
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Admin Console</span>
            </Link>
          ) : null}
        </nav>

        <div className="mt-7 rounded-xl border border-purple-400/20 bg-white/5 p-3.5 text-xs text-slate-300">
          <div className="flex items-center gap-1.5 font-bold text-purple-200">
            <Bell className="h-3.5 w-3.5 text-amber-300" />
            <span>Cross-Device Sync</span>
          </div>
          <p className="mt-1 leading-relaxed text-slate-400">
            Your reading completion and resume position stay synced across sessions.
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/20 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-tr from-brand to-purple-400 text-sm font-bold text-white">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">{user.full_name || "Learner"}</p>
              <p className="truncate text-[11px] text-slate-400">{user.email}</p>
            </div>
          </div>
          <form action={signOut}>
            <SignOutButton />
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-white/10">
        {content}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu backdrop"
            onClick={onCloseMobile}
            className="absolute inset-0 bg-black/50 backdrop-blur-xs"
          />
          <div className="relative h-full w-72 max-w-[85vw] shadow-2xl">{content}</div>
        </div>
      ) : null}
    </>
  );
}
