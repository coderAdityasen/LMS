import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Layers,
  PlayCircle,
  Sparkles,
  TrendingUp,
  Video,
} from "lucide-react";
import { Cover } from "@/components/courses/cover";
import type { DashboardOverview } from "@/lib/types";
import { buttonClass } from "@/lib/ui";
import { formatDate, formatDateTime } from "@/lib/utils";

export function DashboardOverviewView({
  overview,
  firstName,
  isAdmin,
}: {
  overview: DashboardOverview;
  firstName: string | null;
  isAdmin: boolean;
}) {
  const {
    summary,
    courses,
    resumeCourse,
    recentActivity,
    upcomingLiveClass,
    importantUpdates,
    unreadNotifications,
    progressSynced,
    phase2Synced,
    resourcesSynced,
    assessmentsSynced,
    phase5Synced,
  } = overview;

  const stats = [
    {
      label: "Enrolled Courses",
      value: String(summary.enrolledCourses),
      subtext: summary.enrolledCourses === 1 ? "Active program" : "Active programs",
      icon: BookOpen,
      tone: "text-brand bg-brand-soft border-purple-200",
    },
    {
      label: "Overall Progress",
      value: `${summary.overallProgress}%`,
      subtext: `${summary.completedLessons} of ${summary.totalLessons} lessons`,
      icon: TrendingUp,
      tone: "text-emerald-600 bg-emerald-50 border-emerald-200",
    },
    {
      label: "Completed Lessons",
      value: String(summary.completedLessons),
      subtext: summary.totalLessons > 0 ? "Verified completions" : "No lessons yet",
      icon: CheckCircle2,
      tone: "text-indigo-600 bg-indigo-50 border-indigo-200",
    },
    {
      label: "Recent Activity",
      value: String(summary.recentActivityCount),
      subtext: "Latest tracked sessions",
      icon: Clock,
      tone: "text-amber-600 bg-amber-50 border-amber-200",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand">Student Dashboard</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back{firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your enrolled courses, pick up where you left off, and stay on top of upcoming updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/courses"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 sm:text-sm"
          >
            <Layers className="h-4 w-4 text-slate-400" />
            <span>My Courses</span>
          </Link>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark sm:text-sm"
          >
            <span>Explore Catalog</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {(!progressSynced || !phase2Synced || !resourcesSynced || !assessmentsSynced || !phase5Synced) && isAdmin ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 space-y-1">
          {!progressSynced ? (
            <p>
              <strong>Phase 1 migration pending:</strong> Run{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                supabase/migrations/002_lms_expansion.sql
              </code>{" "}
              in Supabase SQL Editor to enable <code>lesson_progress</code> and <code>enrollments</code>.
            </p>
          ) : null}
          {!phase2Synced ? (
            <p>
              <strong>Phase 2 migration pending:</strong> Run{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                supabase/migrations/003_live_classes_notifications.sql
              </code>{" "}
              in Supabase SQL Editor to enable live Zoom classes, announcements, and alerts.
            </p>
          ) : null}
          {!resourcesSynced ? (
            <p>
              <strong>Phase 3 migration pending:</strong> Run{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                supabase/migrations/004_resource_library.sql
              </code>{" "}
              in Supabase SQL Editor to enable the subject-wise Resource Library.
            </p>
          ) : null}
          {!assessmentsSynced ? (
            <p>
              <strong>Phase 4 migration pending:</strong> Run{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                supabase/migrations/005_assessments.sql
              </code>{" "}
              in Supabase SQL Editor to enable quizzes, assignments, marks, and assessment-based completion.
            </p>
          ) : null}
          {!phase5Synced ? (
            <p>
              <strong>Phase 5 migration pending:</strong> Run{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                supabase/migrations/006_certificates_marketplace.sql
              </code>{" "}
              in Supabase SQL Editor to enable certificates, achievements, and bundled packages.
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Learning Summary Cards */}
      <section aria-label="Learning summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.label}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-slate-300"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {card.label}
                </span>
                <span className={`grid h-9 w-9 place-items-center rounded-xl border ${card.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.subtext}</p>
            </article>
          );
        })}
      </section>

      {/* Resume Learning Hero or Empty Library */}
      {resumeCourse ? (
        <section className="grid overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs md:grid-cols-[280px_1fr]">
          <div className="aspect-[16/9] md:aspect-auto">
            <Cover src={resumeCourse.thumbnail_url} alt="" category={resumeCourse.category} />
          </div>
          <div className="flex flex-col justify-between p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold text-brand">
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>{resumeCourse.progressPercent > 0 ? "Continue learning" : "Next up"}</span>
                </span>
                <span className="text-xs font-semibold text-slate-500">{resumeCourse.partner}</span>
              </div>
              <h2 className="mt-2.5 text-xl font-bold text-slate-900 sm:text-2xl">
                {resumeCourse.title}
              </h2>
              <div className="mt-4 max-w-md">
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>
                    {resumeCourse.completedCount} of {resumeCourse.totalLessons} lessons completed
                  </span>
                  <span>{resumeCourse.progressPercent}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-brand transition-all"
                    style={{ width: `${resumeCourse.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href={
                  resumeCourse.resumeLessonId
                    ? `/dashboard/courses/${resumeCourse.id}/${resumeCourse.resumeLessonId}`
                    : `/dashboard/courses/${resumeCourse.id}`
                }
                className={buttonClass("primary", "md")}
              >
                {resumeCourse.progressPercent > 0 ? "Resume learning" : "Start course"}
              </Link>
              <Link
                href={`/dashboard/courses/${resumeCourse.id}`}
                className={buttonClass("outline", "md")}
              >
                View syllabus
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-xs">
          <Sparkles className="mx-auto h-8 w-8 text-brand" />
          <h2 className="mt-3 text-xl font-bold text-slate-900">Your learning library is empty</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Enroll in a course from the catalog to unlock readings, track your progress, and pick up
            where you left off.
          </p>
          <Link href="/courses" className={`${buttonClass("primary", "md")} mt-5`}>
            Browse courses
          </Link>
        </section>
      )}

      {/* Main 2-Column Overview Grid */}
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left 2 Cols: Recent Activity + Enrolled Courses */}
        <div className="min-w-0 space-y-8 lg:col-span-2">
          {/* Recent Activity */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Recent Activity</h2>
                <p className="text-xs text-slate-500">Your latest opened and completed lessons</p>
              </div>
            </div>

            {recentActivity.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-500">
                No lesson activity recorded yet. Open a lesson to start tracking your progress.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentActivity.map((item) => (
                  <li key={`${item.lessonId}-${item.updatedAt}`}>
                    <Link
                      href={`/dashboard/courses/${item.courseId}/${item.lessonId}`}
                      className="flex items-center justify-between gap-4 px-6 py-3.5 transition hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{item.lessonTitle}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{item.courseTitle}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            item.status === "completed"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-purple-200 bg-brand-soft text-brand"
                          }`}
                        >
                          {item.status === "completed" ? "Completed" : "In progress"}
                        </span>
                        <span className="hidden text-xs text-slate-400 sm:inline">
                          {formatDate(item.updatedAt)}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Enrolled Courses Preview */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Enrolled Courses</h2>
                <p className="text-xs text-slate-500">Jump back into any course syllabus</p>
              </div>
              <Link
                href="/dashboard/courses"
                className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:text-brand-dark"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {courses.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-500">
                You have not enrolled in any courses yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {courses.slice(0, 4).map((course) => (
                  <div
                    key={course.id}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200">
                        <Cover src={course.thumbnail_url} alt="" category={course.category} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
                          {course.partner}
                        </p>
                        <Link
                          href={`/dashboard/courses/${course.id}`}
                          className="mt-0.5 block truncate text-sm font-bold text-slate-900 hover:text-brand"
                        >
                          {course.title}
                        </Link>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-brand"
                              style={{ width: `${course.progressPercent}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-500">
                            {course.completedCount}/{course.totalLessons} · {course.progressPercent}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={
                          course.resumeLessonId
                            ? `/dashboard/courses/${course.id}/${course.resumeLessonId}`
                            : `/dashboard/courses/${course.id}`
                        }
                        className={buttonClass("outline", "sm")}
                      >
                        {course.progressPercent > 0 ? "Resume" : "Open"}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Upcoming Live Class + Important Updates */}
        <div className="min-w-0 space-y-6">
          {/* Upcoming Live Class */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">Upcoming Live Class</h2>
                {upcomingLiveClass?.status === "live" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 border border-emerald-200">
                    <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-500" />
                    Live
                  </span>
                ) : null}
              </div>
              <Link
                href="/dashboard/live-classes"
                className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:text-brand-dark"
              >
                <span>All</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {upcomingLiveClass ? (
              <div className="mt-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                  {upcomingLiveClass.courseTitle}
                </p>
                <p className="text-sm font-bold text-slate-900">{upcomingLiveClass.title}</p>
                <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                    <CalendarClock className="h-3.5 w-3.5 text-brand" />
                    <span>
                      {formatDateTime(upcomingLiveClass.startsAt)} · {upcomingLiveClass.durationMinutes} min
                    </span>
                  </p>
                  <p>
                    Teacher: <strong className="text-slate-900">{upcomingLiveClass.teacherName}</strong>
                    {upcomingLiveClass.teacherTitle ? ` · ${upcomingLiveClass.teacherTitle}` : ""}
                  </p>
                  {upcomingLiveClass.zoomMeetingNumber ? (
                    <p>
                      Zoom ID: <code className="font-mono font-semibold">{upcomingLiveClass.zoomMeetingNumber}</code>
                      {upcomingLiveClass.zoomPasscode ? (
                        <span> · Passcode: <code className="font-mono font-semibold">{upcomingLiveClass.zoomPasscode}</code></span>
                      ) : null}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {upcomingLiveClass.zoomJoinUrl ? (
                    <a
                      href={upcomingLiveClass.zoomJoinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${buttonClass("primary", "sm")} flex-1`}
                    >
                      <Video className="h-3.5 w-3.5" />
                      Join Zoom
                    </a>
                  ) : null}
                  <Link href="/dashboard/live-classes" className={buttonClass("outline", "sm")}>
                    Details
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-semibold text-slate-700">No upcoming live session</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Scheduled Zoom classes, timings, instructor details, and join links will appear here.
                </p>
                <Link
                  href="/dashboard/live-classes"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand hover:text-brand-dark"
                >
                  <span>Open Live Classes</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </section>

          {/* Important Updates */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">Important Updates</h2>
                {unreadNotifications > 0 ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    {unreadNotifications} unread
                  </span>
                ) : null}
              </div>
              <Link
                href="/dashboard/schedule"
                className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:text-brand-dark"
              >
                <span>Schedule</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {importantUpdates.length === 0 ? (
              <p className="mt-4 text-xs leading-relaxed text-slate-500">
                Course announcements, new resources, and upcoming deadlines will appear here.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {importantUpdates.map((update) => (
                  <li key={update.id}>
                    <Link
                      href={update.href}
                      className="block rounded-xl border border-slate-100 bg-slate-50/60 p-3 transition hover:border-purple-200 hover:bg-brand-soft/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand shadow-2xs">
                          <Bell className="h-2.5 w-2.5" />
                          {update.kind === "new_content"
                            ? "New content"
                            : update.kind === "deadline"
                            ? "Deadline"
                            : update.kind === "announcement"
                            ? "Announcement"
                            : update.kind === "live_class"
                            ? "Live class"
                            : update.kind === "reminder"
                            ? "Reminder"
                            : "Enrolled"}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatDate(update.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs font-bold text-slate-900">{update.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{update.description}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
