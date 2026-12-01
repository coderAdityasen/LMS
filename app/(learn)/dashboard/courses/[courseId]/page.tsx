import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, ClipboardCheck, FileText, PlayCircle, Video } from "lucide-react";
import { Flash } from "@/components/feedback/flash";
import { requireUser } from "@/lib/auth/current-user";
import {
  getCourse,
  getUserLessonProgress,
  hasCompletedPurchase,
  listCourseAssessmentsForStudent,
  listSyllabus,
} from "@/lib/data/repository";
import { buttonClass } from "@/lib/ui";
import { groupLessons } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const course = await getCourse(courseId);
  return { title: course ? `${course.title} · Syllabus` : "Course" };
}

export default async function CourseHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ enrolled?: string }>;
}) {
  const { courseId } = await params;
  const { enrolled } = await searchParams;
  const user = await requireUser();
  const course = await getCourse(courseId);
  if (!course) notFound();

  const allowed = user.role === "admin" || (await hasCompletedPurchase(user.id, courseId));
  if (!allowed) redirect(`/courses/${courseId}`);

  const [lessons, progress, assessmentsRes] = await Promise.all([
    listSyllabus(courseId),
    getUserLessonProgress(user.id, courseId),
    listCourseAssessmentsForStudent(user.id, courseId, user.role === "admin"),
  ]);

  const assessmentByLesson = new Map<string, (typeof assessmentsRes.items)[number]>();
  for (const item of assessmentsRes.items) {
    if (item.lesson_id && !assessmentByLesson.has(item.lesson_id)) {
      assessmentByLesson.set(item.lesson_id, item);
    }
  }

  const modules = groupLessons(lessons);
  const lessonIds = new Set(lessons.map((item) => item.id));
  const statusByLesson = new Map(
    progress.records.map((record) => [record.lesson_id, record.status] as const),
  );

  const completedCount = lessons.filter((item) => statusByLesson.get(item.id) === "completed").length;
  const percent = lessons.length ? Math.round((completedCount / lessons.length) * 100) : 0;

  const latestTouched = progress.records.find((record) => lessonIds.has(record.lesson_id));
  const firstIncomplete = lessons.find((item) => statusByLesson.get(item.id) !== "completed");
  const resumeTargetId = latestTouched?.lesson_id ?? firstIncomplete?.id ?? lessons[0]?.id ?? null;

  return (
    <div className="space-y-6">
      <Flash message={enrolled ? `You are enrolled in ${course.title}` : undefined} />

      <p className="text-sm text-slate-500">
        <Link href="/dashboard" className="font-semibold text-brand hover:text-brand-dark">
          Dashboard
        </Link>
        <span> / </span>
        <Link href="/dashboard/courses" className="font-semibold text-brand hover:text-brand-dark">
          My Courses
        </Link>
        <span> / {course.title}</span>
      </p>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wide text-brand">
              {course.metadata.partner}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">{course.title}</h1>
            {course.metadata.subtitle ? (
              <p className="mt-2 text-sm leading-6 text-slate-500">{course.metadata.subtitle}</p>
            ) : null}
          </div>

          {resumeTargetId ? (
            <Link
              href={`/dashboard/courses/${course.id}/${resumeTargetId}`}
              className={buttonClass("primary", "lg")}
            >
              <PlayCircle className="h-4 w-4" />
              <span>{completedCount > 0 || latestTouched ? "Resume learning" : "Start first lesson"}</span>
            </Link>
          ) : null}
        </div>

        <div className="mt-5 max-w-md">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>
              {completedCount} of {lessons.length} lessons completed
            </span>
            <span>{percent}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        {modules.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500">
            This course has no lessons yet.
          </p>
        ) : (
          modules.map((module, index) => (
            <section
              key={module.title}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                <h2 className="text-sm font-bold text-slate-900">
                  Module {index + 1} · {module.title}
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  {module.lessons.length} {module.lessons.length === 1 ? "lesson" : "lessons"}
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {module.lessons.map((lesson) => {
                  const status = statusByLesson.get(lesson.id);
                  const isCompleted = status === "completed";
                  const isInProgress = status === "in_progress";
                  const lessonType = lesson.lesson_type ?? "pdf";

                  return (
                    <li key={lesson.id}>
                      <Link
                        href={`/dashboard/courses/${course.id}/${lesson.id}`}
                        className="flex items-start justify-between gap-4 px-5 py-3.5 transition hover:bg-slate-50/70"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          {isCompleted ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          ) : lessonType === "video" ? (
                            <Video className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                          ) : (
                            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                          )}
                          <div className="min-w-0">
                            <span className="block text-sm font-semibold text-slate-900">
                              {lesson.title}
                            </span>
                            {lesson.summary ? (
                              <span className="mt-1 block text-xs leading-5 text-slate-500">
                                {lesson.summary}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          {lessonType !== "pdf" ? (
                            <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-600">
                              {lessonType === "hybrid" ? "Video + PDF" : "Video"}
                            </span>
                          ) : null}
                          {(() => {
                            const linked = assessmentByLesson.get(lesson.id);
                            if (linked) {
                              return (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                    linked.has_passed
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                      : "border-amber-200 bg-amber-50 text-amber-700"
                                  }`}
                                >
                                  <ClipboardCheck className="h-3 w-3" />
                                  {linked.has_passed ? "Assessment passed" : `Pass ${linked.type}`}
                                </span>
                              );
                            }
                            if (lesson.completion_mode === "assessment") {
                              return (
                                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                                  <ClipboardCheck className="h-3 w-3" />
                                  Quiz required
                                </span>
                              );
                            }
                            return null;
                          })()}
                          {isCompleted ? (
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              Completed
                            </span>
                          ) : isInProgress ? (
                            <span className="rounded-full border border-purple-200 bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                              In progress
                            </span>
                          ) : null}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>

      {assessmentsRes.items.length > 0 ? (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ClipboardCheck className="h-4 w-4 text-brand" />
              <span>Course Assignments &amp; Quizzes</span>
            </h2>
            <Link
              href="/dashboard/assessments"
              className="text-xs font-semibold text-brand hover:text-brand-dark"
            >
              All Assessments
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {assessmentsRes.items.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/dashboard/assessments/${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/70"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      <span className="capitalize">{item.type}</span> · Pass {item.passing_score}/
                      {item.max_score}
                      {item.lesson_title ? ` · Unlocks: ${item.lesson_title}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.has_passed
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : item.latest_submission?.status === "submitted"
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-purple-200 bg-brand-soft text-brand"
                      }`}
                    >
                      {item.has_passed
                        ? `Passed (${item.best_score}/${item.max_score})`
                        : item.latest_submission?.status === "submitted"
                        ? "Awaiting review"
                        : item.type === "quiz"
                        ? "Take Quiz"
                        : "Open Assignment"}
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="flex items-center gap-2 text-xs text-slate-500">
        <CheckCircle2 className="h-4 w-4 text-brand" />
        {progress.supported
          ? "Lesson progress and resume position sync automatically across your devices."
          : "Progress is saved in your browser until the Phase 1 database migration is applied."}
      </p>
    </div>
  );
}
