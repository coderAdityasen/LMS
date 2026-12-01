import { notFound } from "next/navigation";
import { AssessmentDetailManager } from "@/components/admin/assessment-detail-manager";
import { getAdminAssessmentDetail } from "@/lib/data/repository";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  const { assessmentId } = await params;
  const detail = await getAdminAssessmentDetail(assessmentId);
  return {
    title: detail.assessment ? `${detail.assessment.title} · Admin` : "Manage Assessment · Admin",
  };
}

export default async function AdminAssessmentDetailPage({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  const { assessmentId } = await params;
  const detail = await getAdminAssessmentDetail(assessmentId);
  if (!detail.assessment) notFound();

  return (
    <AssessmentDetailManager
      assessment={detail.assessment}
      questions={detail.questions}
      submissions={detail.submissions}
    />
  );
}
