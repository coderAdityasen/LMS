"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  HelpCircle,
  Search,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { StudentAssessmentSummaryItem } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

type FilterTab = "all" | "quiz" | "assignment" | "pending" | "passed" | "retry";

function statusMeta(item: StudentAssessmentSummaryItem) {
  if (item.has_passed) {
    return {
      label: "Passed",
      tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }
  const latest = item.latest_submission;
  if (!latest) {
    return {
      label: "Not started",
      tone: "border-slate-200 bg-slate-50 text-slate-600",
    };
  }
  if (latest.status === "submitted") {
    return {
      label: "Awaiting review",
      tone: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }
  if (latest.status === "failed") {
    return {
      label: "Needs retry",
      tone: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }
  return {
    label: "Graded",
    tone: "border-indigo-200 bg-indigo-50 text-indigo-700",
  };
}

export function AssessmentsOverviewView({
  items,
  supported,
  isAdmin,
}: {
  items: StudentAssessmentSummaryItem[];
  supported: boolean;
  isAdmin: boolean;
}) {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<FilterTab>("all");
  const [courseFilter, setCourseFilter] = useState<string>("all");

  const courses = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      map.set(item.course_id, item.course_title);
    }
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [items]);

  const metrics = useMemo(() => {
    const passedCount = items.filter((i) => i.has_passed).length;
    const awaitingCount = items.filter((i) => i.latest_submission?.status === "submitted").length;
    const scoredItems = items.filter((i) => typeof i.best_score === "number" && i.max_score > 0);
    const avgPercent = scoredItems.length
      ? Math.round(
          scoredItems.reduce(
            (sum, i) => sum + ((i.best_score ?? 0) / i.max_score) * 100,
            0,
          ) / scoredItems.length,
        )
      : 0;
    const totalAttempts = items.reduce((sum, i) => sum + i.attempts_count, 0);
    return {
      total: items.length,
      passedCount,
      awaitingCount,
      avgPercent,
      totalAttempts,
      scoredItems,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (courseFilter !== "all" && item.course_id !== courseFilter) return false;
      if (tab === "quiz" && item.type !== "quiz") return false;
      if (tab === "assignment" && item.type !== "assignment") return false;
      if (tab === "pending" && item.latest_submission && item.latest_submission.status !== "submitted") {
        return false;
      }
      if (tab === "passed" && !item.has_passed) return false;
      if (tab === "retry" && (item.has_passed || item.latest_submission?.status !== "failed")) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.course_title.toLowerCase().includes(q) ||
        (item.lesson_title ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, tab, courseFilter]);

  const tabs: Array<{ key: FilterTab; label: string }> = [
    { key: "all", label: `All (${items.length})` },
    { key: "quiz", label: `Quizzes (${items.filter((i) => i.type === "quiz").length})` },
    { key: "assignment", label: `Assignments (${items.filter((i) => i.type === "assignment").length})` },
    {
      key: "pending",
      label: `Pending (${items.filter((i) => !i.latest_submission || i.latest_submission.status === "submitted").length})`,
    },
    { key: "passed", label: `Passed (${items.filter((i) => i.has_passed).length})` },
    {
      key: "retry",
      label: `Needs Retry (${items.filter((i) => !i.has_passed && i.latest_submission?.status === "failed").length})`,
    },
  ];

  return (
    <div className="space-y-6">
      {!supported && isAdmin ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Phase 4 migration pending:</strong> Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
            supabase/migrations/005_assessments.sql
          </code>{" "}
          in Supabase SQL Editor to enable quizzes, assignment submissions, grading, and assessment-based lesson completion.
        </div>
      ) : null}

      {/* Summary & Improvement Stats */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Assessments Passed
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600">
              <Award className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {metrics.passedCount} / {metrics.total}
          </p>
          <p className="mt-1 text-xs text-slate-500">Completed passing requirements</p>
        </article>

        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Average Best Score
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-purple-200 bg-brand-soft text-brand">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {metrics.avgPercent}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {metrics.scoredItems.length} graded{" "}
            {metrics.scoredItems.length === 1 ? "item" : "items"}
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Awaiting Review
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {metrics.awaitingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Submitted for instructor marks</p>
        </article>

        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Submissions
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-600">
              <ClipboardCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {metrics.totalAttempts}
          </p>
          <p className="mt-1 text-xs text-slate-500">Quiz attempts &amp; deliverables</p>
        </article>
      </section>

      {/* Score Progression Breakdown */}
      {metrics.scoredItems.length > 0 ? (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand" />
                <span>Marks &amp; Score Improvement</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Compare your best marks against the passing threshold for each graded quiz or assignment.
              </p>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {metrics.scoredItems.slice(0, 6).map((item) => {
              const bestPct = Math.min(100, Math.round(((item.best_score ?? 0) / item.max_score) * 100));
              const passPct = Math.min(100, Math.round((item.passing_score / item.max_score) * 100));
              return (
                <Link
                  key={item.id}
                  href={`/dashboard/assessments/${item.id}`}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 transition hover:border-brand/40 hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-slate-900">{item.title}</span>
                    <span
                      className={`shrink-0 text-xs font-extrabold ${
                        item.has_passed ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {bestPct}%
                    </span>
                  </div>
                  <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${item.has_passed ? "bg-emerald-500" : "bg-brand"}`}
                      style={{ width: `${bestPct}%` }}
                    />
                    <div
                      title={`Passing: ${passPct}%`}
                      className="absolute inset-y-0 w-0.5 bg-slate-900/60"
                      style={{ left: `${passPct}%` }}
                    />
                  </div>
                  <p className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Best {item.best_score}/{item.max_score} (Pass {item.passing_score})
                    </span>
                    <span>
                      {item.attempts_count} {item.attempts_count === 1 ? "attempt" : "attempts"}
                    </span>
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Filter Toolbar */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search quizzes, assignments, courses, or lessons..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm outline-none transition focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
            />
          </div>

          {courses.length > 1 ? (
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter by course"
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-brand"
            >
              <option value="all">All Enrolled Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === t.key
                  ? "bg-brand text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Assessment Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
          <ClipboardCheck className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-bold text-slate-900">No assessments match your filter</h2>
          <p className="mt-1 text-sm text-slate-500">
            {items.length === 0
              ? "Published quizzes and assignments from your enrolled courses will appear here."
              : "Try clearing your search or selecting All."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const meta = statusMeta(item);
            const latest = item.latest_submission;
            const actionLabel = item.type === "quiz"
              ? item.has_passed
                ? "Review / Retake Quiz"
                : latest
                ? "Retry Quiz"
                : "Attempt Quiz"
              : latest
              ? "Review / Resubmit"
              : "Open & Submit";

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-slate-300"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          item.type === "quiz"
                            ? "border-purple-200 bg-brand-soft text-brand"
                            : "border-indigo-200 bg-indigo-50 text-indigo-700"
                        }`}
                      >
                        {item.type === "quiz" ? (
                          <HelpCircle className="h-3 w-3" />
                        ) : (
                          <FileText className="h-3 w-3" />
                        )}
                        {item.type}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        {item.course_title}
                      </span>
                    </div>

                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.tone}`}>
                      {meta.label}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900">{item.title}</h3>
                  {item.lesson_title ? (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Completes lesson: {item.lesson_title}
                    </p>
                  ) : null}

                  {item.instructions ? (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {item.instructions}
                    </p>
                  ) : null}

                  <dl className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <dt className="font-semibold text-slate-400">Passing Marks</dt>
                      <dd className="mt-0.5 font-bold text-slate-800">
                        {item.passing_score} / {item.max_score}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-400">
                        {item.type === "quiz" ? "Questions" : "Deadline"}
                      </dt>
                      <dd className="mt-0.5 font-bold text-slate-800">
                        {item.type === "quiz"
                          ? `${item.question_count ?? 0} questions`
                          : item.due_at
                          ? formatDateTime(item.due_at)
                          : "Self-paced"}
                      </dd>
                    </div>
                    {item.best_score !== null ? (
                      <div>
                        <dt className="font-semibold text-slate-400">Best Marks</dt>
                        <dd className="mt-0.5 font-bold text-emerald-700">
                          {item.best_score} / {item.max_score}
                        </dd>
                      </div>
                    ) : null}
                    {item.due_at && item.type === "quiz" ? (
                      <div>
                        <dt className="font-semibold text-slate-400">Deadline</dt>
                        <dd className="mt-0.5 font-bold text-slate-800">{formatDateTime(item.due_at)}</dd>
                      </div>
                    ) : null}
                  </dl>

                  {latest?.feedback ? (
                    <p className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-950">
                      <strong className="font-bold">Feedback:</strong> {latest.feedback}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500">
                    {item.attempts_count > 0
                      ? `${item.attempts_count} ${item.attempts_count === 1 ? "attempt" : "attempts"}`
                      : "Ready to start"}
                  </span>

                  <Link
                    href={`/dashboard/assessments/${item.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark"
                  >
                    <span>{actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
