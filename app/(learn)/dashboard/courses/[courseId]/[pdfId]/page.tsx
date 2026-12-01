import { notFound, redirect } from "next/navigation";
import { PdfViewer } from "@/components/pdf/pdf-viewer";
import { getCurrentUser, requireUser } from "@/lib/auth/current-user";
import {
  getLessonForViewer,
  getUserLessonProgress,
  listCourseAssessmentsForStudent,
} from "@/lib/data/repository";

export async function generateMetadata({ params }: { params: Promise<{ courseId: string; pdfId: string }> }) {
  const { courseId, pdfId } = await params;
  const user = await getCurrentUser();
  if (!user) return { title: "Reading" };
  const lesson = await getLessonForViewer(courseId, pdfId, user);
  return { title: lesson.ok ? lesson.lesson.title : "Reading" };
}

export default async function LessonPage({ params }: { params: Promise<{ courseId: string; pdfId: string }> }) {
  const { courseId, pdfId } = await params;
  const user = await requireUser();
  const [result, progress, assessmentsRes] = await Promise.all([
    getLessonForViewer(courseId, pdfId, user),
    getUserLessonProgress(user.id, courseId),
    listCourseAssessmentsForStudent(user.id, courseId, user.role === "admin"),
  ]);

  if (!result.ok && result.reason === "forbidden") redirect(`/courses/${courseId}`);
  if (!result.ok) notFound();

  const completedIds = progress.records
    .filter((record) => record.status === "completed")
    .map((record) => record.lesson_id);
  const currentProgress = progress.records.find((record) => record.lesson_id === result.lesson.id);
  const linked = assessmentsRes.items.find((item) => item.lesson_id === result.lesson.id) ?? null;

  return (
    <PdfViewer
      courseId={result.course.id}
      courseTitle={result.course.title}
      lesson={result.lesson}
      lessons={result.lessons}
      src={result.src}
      initialCompletedIds={completedIds}
      progressSynced={progress.supported}
      initialPositionSeconds={currentProgress?.last_position_seconds ?? 0}
      linkedAssessment={
        linked
          ? {
              id: linked.id,
              title: linked.title,
              type: linked.type,
              passingScore: linked.passing_score,
              maxScore: linked.max_score,
              hasPassed: linked.has_passed,
              bestScore: linked.best_score,
            }
          : null
      }
    />
  );
}
