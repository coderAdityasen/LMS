import { notFound, redirect } from "next/navigation";
import { AssessmentRunner } from "@/components/dashboard/assessment-runner";
import { requireUser } from "@/lib/auth/current-user";
import { getStudentAssessmentDetail } from "@/lib/data/repository";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  const { assessmentId } = await params;
  const user = await requireUser();
  const detail = await getStudentAssessmentDetail(assessmentId, user.id, user.role === "admin");
  return {
    title: detail.ok ? detail.assessment.title : "Assessment",
  };
}

export default async function StudentAssessmentDetailPage({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  const { assessmentId } = await params;
  const user = await requireUser();
  const detail = await getStudentAssessmentDetail(assessmentId, user.id, user.role === "admin");

  if (!detail.ok) {
    if (detail.reason === "forbidden") redirect("/dashboard/assessments");
    notFound();
  }

  return (
    <AssessmentRunner
      assessment={detail.assessment}
      questions={detail.questions}
      submissions={detail.submissions}
      hasPassed={detail.hasPassed}
      bestScore={detail.bestScore}
    />
  );
}
