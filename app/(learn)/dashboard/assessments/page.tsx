import { AssessmentsOverviewView } from "@/components/dashboard/assessments-overview";
import { requireUser } from "@/lib/auth/current-user";
import { listStudentAssessments } from "@/lib/data/repository";

export const metadata = { title: "Assignments & Tests" };

export default async function StudentAssessmentsPage() {
  const user = await requireUser();
  const res = await listStudentAssessments(user.id, user.role === "admin");

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand">
          Assignments &amp; Tests
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Quizzes, deliverables, marks &amp; progress
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Attempt interactive quizzes, submit coursework deliverables, review instructor feedback, and track score improvement.
        </p>
      </div>

      <AssessmentsOverviewView
        items={res.items}
        supported={res.supported}
        isAdmin={user.role === "admin"}
      />
    </div>
  );
}
