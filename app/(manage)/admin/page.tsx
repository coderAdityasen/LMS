import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { getAdminStats } from "@/lib/data/repository";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata = { title: "Executive Overview · Admin" };

export default async function AdminHomePage() {
  const stats = await getAdminStats();

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
              Overview
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft border border-brand/20 px-2.5 py-0.5 text-xs font-semibold text-brand-text">
              <Sparkles className="h-3 w-3 text-brand-text" />
              Live Platform
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">
            Real-time enrollment metrics, revenue performance, and student activity.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/courses/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-brand-dark transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>New Course</span>
          </Link>
          <Link
            href="/admin/subscriptions"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-elevated px-4 py-2 text-xs sm:text-sm font-semibold text-ink shadow-xs hover:bg-canvas transition-colors"
          >
            <CreditCard className="h-4 w-4 text-muted" />
            <span>Subscriptions</span>
          </Link>
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-elevated px-4 py-2 text-xs sm:text-sm font-semibold text-ink shadow-xs hover:bg-canvas transition-colors"
          >
            <GraduationCap className="h-4 w-4 text-muted" />
            <span>Students</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <StatsCards stats={stats} />

      {/* Two-Column Grid: Recent Subscriptions + Operations */}
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Recent Subscriptions Table (2 cols) */}
        <div className="lg:col-span-2 overflow-hidden rounded-2xl border border-line bg-elevated shadow-xs">
          <div className="flex items-center justify-between border-b border-line px-6 py-4">
            <div>
              <h2 className="text-base font-bold text-ink">Recent Enrollments &amp; Subscriptions</h2>
              <p className="text-xs text-muted">Latest course purchases and student registrations</p>
            </div>
            <Link
              href="/admin/subscriptions"
              className="inline-flex items-center gap-1 text-xs font-bold text-brand-text hover:opacity-80 transition-opacity"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-canvas text-[11px] font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-6 py-3">Learner</th>
                  <th className="px-6 py-3">Course</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {stats.recent.map((row) => {
                  const initial = (row.learner || "L").charAt(0).toUpperCase();
                  return (
                    <tr key={row.id} className="transition-colors hover:bg-canvas/60">
                      <td className="px-6 py-3.5 font-semibold text-ink">
                        <div className="flex items-center gap-2.5">
                          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-tr from-brand to-sky-500 text-xs font-bold text-white shadow-2xs">
                            {initial}
                          </div>
                          <span className="truncate max-w-[140px]">{row.learner}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-muted font-medium truncate max-w-[200px]">
                        {row.course}
                      </td>
                      <td className="px-6 py-3.5 font-bold text-ink">
                        {formatPrice(row.amount)}
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900/50">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          <span className="capitalize">{row.status}</span>
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-muted">
                        {formatDate(row.purchased_at)}
                      </td>
                    </tr>
                  );
                })}
                {stats.recent.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-sm text-muted">
                      No enrollments recorded yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Hub Sidebar (1 col) */}
        <div className="space-y-6">
          {/* Quick Hub Shortcuts */}
          <div className="rounded-2xl border border-line bg-elevated p-6 shadow-xs">
            <h2 className="text-base font-bold text-ink">Management Shortcuts</h2>
            <p className="mt-0.5 text-xs text-muted">Quick access to key operational tasks</p>

            <div className="mt-4 space-y-2.5">
              <Link
                href="/admin/courses"
                className="group flex items-center justify-between rounded-xl border border-line bg-canvas/70 p-3 text-sm font-semibold text-ink transition-all hover:border-brand/40 hover:bg-brand-soft/50"
              >
                <div className="flex items-center gap-3">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-soft text-brand-text">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-bold text-ink group-hover:text-brand-text transition-colors">
                      Course Catalog &amp; PDFs
                    </p>
                    <p className="text-xs font-normal text-muted">Edit courses &amp; upload PDFs</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted group-hover:text-brand-text group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link
                href="/admin/users"
                className="group flex items-center justify-between rounded-xl border border-line bg-canvas/70 p-3 text-sm font-semibold text-ink transition-all hover:border-sky-400/50 hover:bg-sky-50/50 dark:hover:bg-sky-950/30"
              >
                <div className="flex items-center gap-3">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-bold text-ink group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                      Student Directory
                    </p>
                    <p className="text-xs font-normal text-muted">Roles, spend &amp; profiles</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link
                href="/admin/subscriptions"
                className="group flex items-center justify-between rounded-xl border border-line bg-canvas/70 p-3 text-sm font-semibold text-ink transition-all hover:border-amber-400/50 hover:bg-amber-50/50 dark:hover:bg-amber-950/30"
              >
                <div className="flex items-center gap-3">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-bold text-ink group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                      Subscriptions &amp; Orders
                    </p>
                    <p className="text-xs font-normal text-muted">Orders, receipts &amp; status</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted group-hover:text-amber-600 dark:group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
              </Link>
            </div>
          </div>

          {/* Infrastructure Health Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-900 to-[#0B132B] p-6 text-white shadow-xs">
            <div className="flex items-center gap-2 font-bold text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-sm">Supabase Infrastructure</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Your courses, students, and subscriptions are managed under strict PostgreSQL Row Level Security.
            </p>
            <div className="mt-4 space-y-2 border-t border-slate-800 pt-4 text-xs text-slate-400">
              <div className="flex items-center justify-between">
                <span>Database</span>
                <span className="font-semibold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Online
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>PDF Storage Bucket</span>
                <span className="font-semibold text-slate-200">course-pdfs (Private)</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Access Control</span>
                <span className="font-semibold text-indigo-400">Signed URLs (1h)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
