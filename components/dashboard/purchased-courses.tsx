"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cover } from "@/components/courses/cover";
import type { LearningItem } from "@/lib/types";
import { buttonClass } from "@/lib/ui";

function readCompleted(courseId: string) {
  try {
    const value = JSON.parse(localStorage.getItem(`meridian-complete:${courseId}`) || "[]");
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

function readLast(courseId: string) {
  try {
    return localStorage.getItem(`meridian-last:${courseId}`);
  } catch {
    return null;
  }
}

export function PurchasedCourses({
  courses,
  progressSynced = true,
}: {
  courses: LearningItem[];
  progressSynced?: boolean;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!progressSynced) setReady(true);
  }, [progressSynced]);

  if (courses.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-xs">
        <h2 className="text-2xl font-bold text-slate-900">Your library is empty</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          Enroll in a course and your readings, syllabus, and progress will stay here.
        </p>
        <Link href="/courses" className={`${buttonClass("primary", "md")} mt-6`}>
          Browse the catalog
        </Link>
      </div>
    );
  }

  const progress = courses.map((course) => {
    const localDone =
      !progressSynced && ready
        ? readCompleted(course.id).filter((id) => course.lessonIds.includes(id)).length
        : 0;
    const localLast = !progressSynced && ready ? readLast(course.id) : null;

    const done = progressSynced ? course.completedCount : Math.max(course.completedCount, localDone);
    const total = course.totalLessons || course.lessonIds.length;
    const percent = total ? Math.round((done / total) * 100) : 0;
    const resume =
      course.resumeLessonId ??
      (localLast && course.lessonIds.includes(localLast) ? localLast : course.firstLessonId);

    return { ...course, done, total, percent, resume };
  });

  const current =
    progress.find((course) => course.percent > 0 && course.percent < 100) ??
    progress.find((course) => course.resume) ??
    progress[0];

  return (
    <div className="grid gap-8">
      {current?.resume ? (
        <section className="grid overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs md:grid-cols-[280px_1fr]">
          <div className="aspect-[16/9] md:aspect-auto">
            <Cover src={current.thumbnail_url} alt="" category={current.category} />
          </div>
          <div className="p-6">
            <p className="text-xs font-bold uppercase tracking-wide text-brand">Continue learning</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">{current.title}</h2>
            <p className="mt-1 text-sm text-slate-500">{current.partner}</p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-brand" style={{ width: `${current.percent}%` }} />
            </div>
            <p className="mt-2 text-sm text-slate-500">
              {current.done} of {current.total} lessons completed ({current.percent}%)
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href={`/dashboard/courses/${current.id}/${current.resume}`}
                className={buttonClass("primary", "md")}
              >
                {current.percent > 0 ? "Resume learning" : "Start course"}
              </Link>
              <Link href={`/dashboard/courses/${current.id}`} className={buttonClass("outline", "md")}>
                Course syllabus
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="mb-4 text-xl font-bold text-slate-900">All enrolled courses</h2>
        <div className="grid gap-4">
          {progress.map((course) => (
            <div
              key={course.id}
              className="grid gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-purple-300 sm:grid-cols-[180px_1fr_auto] sm:items-center"
            >
              <Link
                href={`/dashboard/courses/${course.id}`}
                className="aspect-[16/9] overflow-hidden rounded-xl border border-slate-100"
              >
                <Cover src={course.thumbnail_url} alt="" category={course.category} />
              </Link>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-brand">{course.partner}</p>
                <Link
                  href={`/dashboard/courses/${course.id}`}
                  className="mt-1 block truncate text-base font-bold text-slate-900 hover:text-brand"
                >
                  {course.title}
                </Link>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${course.percent}%` }} />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {course.done} of {course.total} lessons · {course.percent}%
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {course.resume ? (
                  <Link
                    href={`/dashboard/courses/${course.id}/${course.resume}`}
                    className={buttonClass("primary", "sm")}
                  >
                    {course.percent > 0 ? "Resume" : "Start"}
                  </Link>
                ) : null}
                <Link href={`/dashboard/courses/${course.id}`} className={buttonClass("outline", "sm")}>
                  Syllabus
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
