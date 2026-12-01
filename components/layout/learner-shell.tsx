"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Bell, BookOpen, Compass, Menu } from "lucide-react";
import { LearnerSidebar } from "@/components/layout/learner-sidebar";
import type { SessionUser } from "@/lib/types";

const LESSON_PLAYER_PATTERN = /^\/dashboard\/courses\/[^/]+\/[^/]+$/;

export function LearnerShell({
  user,
  unreadNotifications = 0,
  children,
}: {
  user: SessionUser;
  unreadNotifications?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Keep the PDF / lesson player full-screen without sidebar chrome
  if (LESSON_PLAYER_PATTERN.test(pathname)) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-900 lg:flex-row">
      <LearnerSidebar
        user={user}
        unreadNotifications={unreadNotifications}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
              <BookOpen className="h-3.5 w-3.5" />
              <span>My Learning</span>
            </span>
            <span className="hidden text-xs text-slate-400 sm:inline-block">
              Eminence Career Solution
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/dashboard/schedule"
              aria-label="Schedule and notifications"
              className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
            >
              <Bell className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden sm:inline">Alerts</span>
              {unreadNotifications > 0 ? (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                  {unreadNotifications}
                </span>
              ) : null}
            </Link>
            <Link
              href="/dashboard/courses"
              className="hidden rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 sm:inline-flex"
            >
              My Courses
            </Link>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-brand-dark sm:px-3.5"
            >
              <Compass className="h-3.5 w-3.5" />
              <span className="sm:hidden">Explore</span>
              <span className="hidden sm:inline">Explore Courses</span>
            </Link>
          </div>
        </header>

        <main id="content" className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
