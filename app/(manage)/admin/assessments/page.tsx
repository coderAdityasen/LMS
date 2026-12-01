import { AssessmentForm } from "@/components/admin/assessment-form";
import { AssessmentList } from "@/components/admin/assessment-list";
import {
  listAllAssessments,
  listAllCourses,
  listCoursePdfs,
} from "@/lib/data/repository";

export const metadata = { title: "Assignments & Tests · Admin" };

export default async function AdminAssessmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string }>;
}) {
  const { courseId } = await searchParams;
  const [courses, assessmentsRes] = await Promise.all([
    listAllCourses(),
    listAllAssessments(),
  ]);

  const lessonEntries = await Promise.all(
    courses.map(async (course) => {
      const pdfs = await listCoursePdfs(course.id);
      return [
        course.id,
        pdfs.map((p) => ({
          id: p.id,
          title: p.title,
          module_title: p.module_title,
          completion_mode: p.completion_mode,
        })),
      ] as const;
    }),
  );
  const lessonsByCourse = Object.fromEntries(lessonEntries);

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200/80 pb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
          Assessment Center
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Assignments &amp; Tests
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Build interactive quizzes, post graded assignments, review learner submissions, and automate lesson completion.
        </p>
      </div>

      {!assessmentsRes.supported ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <strong>Database setup required:</strong> Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
            supabase/migrations/005_assessments.sql
          </code>{" "}
          in Supabase SQL Editor before creating or grading assessments.
        </div>
      ) : null}

      <AssessmentForm
        courses={courses.map((c) => ({ id: c.id, title: c.title }))}
        lessonsByCourse={lessonsByCourse}
        defaultCourseId={courseId}
      />

      <AssessmentList items={assessmentsRes.items} />
    </div>
  );
}
