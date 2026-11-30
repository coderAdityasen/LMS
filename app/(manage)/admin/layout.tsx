import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { requireAdmin } from "@/lib/auth/current-user";
import { buttonClass } from "@/lib/ui";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();

  return (
    <div className="min-h-screen bg-canvas text-ink lg:flex">
      <AdminSidebar user={user} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-surface/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Local / Live Ready
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-line bg-elevated px-3 py-1.5 text-xs font-semibold text-ink shadow-xs hover:bg-canvas transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5 text-muted" />
              <span>Learner View</span>
            </Link>

            <Link
              href="/admin/courses/new"
              className={buttonClass("primary", "sm")}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Course</span>
            </Link>
          </div>
        </header>

        {/* Content Body */}
        <main id="content" className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
