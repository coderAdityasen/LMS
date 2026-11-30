"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Briefcase, Cloud, Code, Menu, Shield, X } from "lucide-react";
import { CATEGORIES } from "@/lib/catalog";
import { SignOutItem } from "@/components/auth/sign-out-item";
import { NavSearch } from "@/components/layout/nav-search";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import type { SessionUser } from "@/lib/types";
import { buttonClass } from "@/lib/ui";

const CATEGORY_ICONS: Record<string, typeof Cloud> = {
  Cloud,
  "Cyber Security": Shield,
  Developer: Code,
  "Project Management": Briefcase,
};

export function MobileDrawer({ user }: { user: SessionUser | null }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={open}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-elevated text-ink transition hover:border-brand/40 hover:bg-brand-soft hover:text-brand-text"
      >
        <Menu className="h-4 w-4" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="fixed inset-y-0 right-0 z-10 flex w-full max-w-xs flex-col border-l border-line bg-elevated text-ink shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
              <span className="text-sm font-extrabold tracking-tight text-ink">Menu</span>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-canvas text-muted transition hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              <Suspense fallback={null}>
                <NavSearch />
              </Suspense>

              <div>
                <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                  Categories
                </p>
                <div className="mt-2 space-y-1">
                  {CATEGORIES.map((category) => {
                    const Icon = CATEGORY_ICONS[category.name] || Cloud;
                    return (
                      <Link
                        key={category.name}
                        href={`/courses?category=${encodeURIComponent(category.name)}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-semibold text-ink transition hover:bg-brand-soft/60 hover:text-brand-text"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-text">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span>{category.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-line pt-4 space-y-1">
                <Link
                  href="/courses"
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-semibold text-ink transition hover:bg-brand-soft/60 hover:text-brand-text"
                >
                  All Courses
                </Link>
                <Link
                  href="/about"
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-semibold text-ink transition hover:bg-brand-soft/60 hover:text-brand-text"
                >
                  About Us
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-semibold text-ink transition hover:bg-brand-soft/60 hover:text-brand-text"
                >
                  Contact Us
                </Link>
              </div>
            </div>

            <div className="border-t border-line bg-canvas/70 p-4 space-y-2">
              {user ? (
                <>
                  <div className="px-1 pb-1">
                    <p className="text-sm font-bold text-ink truncate">
                      {user.full_name || "Learner"}
                    </p>
                    <p className="text-xs text-muted truncate">{user.email}</p>
                  </div>
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className={buttonClass("primary", "sm", "w-full justify-start")}
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>My Learning</span>
                  </Link>
                  {user.role === "admin" ? (
                    <Link
                      href="/admin"
                      onClick={() => setOpen(false)}
                      className={buttonClass("outline", "sm", "w-full justify-start")}
                    >
                      <Shield className="h-4 w-4 text-brand-text" />
                      <span>Admin Console</span>
                    </Link>
                  ) : null}
                  <SignOutItem className="font-semibold text-xs text-rose-600 dark:text-rose-400" />
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className={buttonClass("outline", "sm")}
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className={buttonClass("primary", "sm")}
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
