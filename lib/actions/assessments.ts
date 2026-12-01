"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth/current-user";
import {
  addAssessmentQuestion,
  createAssessment,
  deleteAssessment,
  deleteAssessmentQuestion,
  gradeAssessmentSubmission,
  storeSubmissionFile,
  submitAssignmentWork,
  submitQuizAttempt,
  toggleAssessmentPublished,
} from "@/lib/data/repository";
import type { ActionState } from "@/lib/types";
import {
  assessmentQuestionSchema,
  assessmentSchema,
  assignmentSubmitSchema,
  gradeSubmissionSchema,
} from "@/lib/validators";

function refreshAssessmentPaths(assessmentId?: string, courseId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/courses");
  revalidatePath("/dashboard/assessments");
  revalidatePath("/dashboard/schedule");
  revalidatePath("/admin/assessments");
  if (assessmentId) {
    revalidatePath(`/dashboard/assessments/${assessmentId}`);
    revalidatePath(`/admin/assessments/${assessmentId}`);
  }
  if (courseId) {
    revalidatePath(`/dashboard/courses/${courseId}`);
  }
}

export async function createAssessmentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = assessmentSchema.safeParse({
    course_id: formData.get("course_id") || "",
    lesson_id: formData.get("lesson_id") || "",
    title: formData.get("title"),
    type: formData.get("type") || "quiz",
    instructions: formData.get("instructions") || "",
    due_at: formData.get("due_at") || "",
    max_score: formData.get("max_score") || 100,
    passing_score: formData.get("passing_score") || 70,
    time_limit_minutes: formData.get("time_limit_minutes") || 0,
    is_published: formData.get("is_published") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the assessment fields." };
  }

  const dueIso = parsed.data.due_at ? new Date(parsed.data.due_at).toISOString() : null;
  const timeLimit =
    parsed.data.time_limit_minutes && parsed.data.time_limit_minutes > 0
      ? parsed.data.time_limit_minutes
      : null;

  try {
    const res = await createAssessment({
      courseId: parsed.data.course_id,
      lessonId: parsed.data.lesson_id || null,
      title: parsed.data.title,
      type: parsed.data.type,
      instructions: parsed.data.instructions || null,
      dueAt: dueIso,
      maxScore: parsed.data.max_score,
      passingScore: parsed.data.passing_score,
      timeLimitMinutes: timeLimit,
      isPublished: parsed.data.is_published,
      notifyStudents: formData.get("notify_students") === "on",
      createdBy: admin.id,
    });

    refreshAssessmentPaths(res.id, parsed.data.course_id);
    return {
      ok: true,
      message:
        res.notifiedCount > 0
          ? `Assessment created and ${res.notifiedCount} enrolled learner(s) notified.`
          : "Assessment saved.",
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save assessment." };
  }
}

export async function toggleAssessmentPublishAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const isPublished = formData.get("is_published") === "true";
  if (!id) return;
  await toggleAssessmentPublished(id, isPublished);
  refreshAssessmentPaths(id);
}

export async function deleteAssessmentAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await deleteAssessment(id);
  refreshAssessmentPaths(id);
}

export async function addAssessmentQuestionAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const questionType = String(formData.get("question_type") || "mcq");
  const rawOptions = String(formData.get("options_text") ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let correctAnswer: string | string[];
  if (questionType === "multi_select") {
    correctAnswer = String(formData.get("correct_answer") ?? "")
      .split(/\r?\n|\|/)
      .map((item) => item.trim())
      .filter(Boolean);
  } else {
    correctAnswer = String(formData.get("correct_answer") ?? "").trim();
  }

  const parsed = assessmentQuestionSchema.safeParse({
    assessment_id: formData.get("assessment_id") || "",
    prompt: formData.get("prompt"),
    question_type: questionType,
    options: rawOptions,
    correct_answer: correctAnswer,
    points: formData.get("points") || 10,
    sort_order: formData.get("sort_order") || 0,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check question fields." };
  }

  if (parsed.data.question_type !== "short_answer" && parsed.data.options.length < 2) {
    return { error: "Provide at least 2 answer options (one per line)." };
  }

  if (
    parsed.data.question_type === "mcq" &&
    (typeof parsed.data.correct_answer !== "string" || !parsed.data.correct_answer)
  ) {
    return { error: "Specify the exact correct option text." };
  }

  if (
    parsed.data.question_type === "multi_select" &&
    (!Array.isArray(parsed.data.correct_answer) || parsed.data.correct_answer.length === 0)
  ) {
    return { error: "Provide at least one correct option (separated by | or new lines)." };
  }

  try {
    await addAssessmentQuestion({
      assessmentId: parsed.data.assessment_id,
      prompt: parsed.data.prompt,
      questionType: parsed.data.question_type,
      options: parsed.data.options,
      correctAnswer: parsed.data.correct_answer,
      points: parsed.data.points,
      sortOrder: parsed.data.sort_order,
    });
    refreshAssessmentPaths(parsed.data.assessment_id);
    return { ok: true, message: "Question added to quiz." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add question." };
  }
}

export async function deleteAssessmentQuestionAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const questionId = String(formData.get("question_id") ?? "");
  const assessmentId = String(formData.get("assessment_id") ?? "");
  if (!questionId) return;
  await deleteAssessmentQuestion(questionId);
  refreshAssessmentPaths(assessmentId || undefined);
}

export async function submitQuizAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const assessmentId = String(formData.get("assessment_id") ?? "").trim();
  const rawAnswersJson = String(formData.get("answers_json") ?? "{}");
  if (!assessmentId) return { error: "Missing assessment ID." };

  let answers: Record<string, string | string[]>;
  try {
    const decoded = JSON.parse(rawAnswersJson) as unknown;
    answers =
      decoded && typeof decoded === "object" && !Array.isArray(decoded)
        ? (decoded as Record<string, string | string[]>)
        : {};
  } catch {
    return { error: "Could not read quiz responses. Please try again." };
  }

  try {
    const res = await submitQuizAttempt({
      assessmentId,
      userId: user.id,
      isAdmin: user.role === "admin",
      answers,
    });

    refreshAssessmentPaths(assessmentId);
    if (res.status === "passed") {
      return {
        ok: true,
        message: res.lessonCompleted
          ? `Passed (${res.score}/${res.maxScore})! Linked lesson marked completed.`
          : `Passed with ${res.score}/${res.maxScore}!`,
      };
    }
    if (res.status === "failed") {
      return {
        ok: true,
        message: `Scored ${res.score}/${res.maxScore} (passing: ${res.passingScore}). You can review and retry.`,
      };
    }
    return {
      ok: true,
      message: "Quiz submitted for instructor review.",
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Quiz submission failed." };
  }
}

export async function submitAssignmentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = assignmentSubmitSchema.safeParse({
    assessment_id: formData.get("assessment_id") || "",
    submission_text: formData.get("submission_text") || "",
    external_url: formData.get("external_url") || "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your assignment submission." };
  }

  const file = formData.get("file");
  const hasFile = file instanceof File && file.size > 0;
  const text = parsed.data.submission_text?.trim() || "";
  const externalUrl = parsed.data.external_url?.trim() || "";

  if (!hasFile && !text && !externalUrl) {
    return { error: "Provide written notes, upload a deliverable file, or attach a link." };
  }

  try {
    let filePath: string | null = externalUrl || null;
    let fileName: string | null = null;
    let fileSizeBytes: number | null = null;

    if (hasFile) {
      const stored = await storeSubmissionFile(user.id, file);
      filePath = stored.filePath;
      fileName = stored.fileName;
      fileSizeBytes = stored.fileSizeBytes;
    }

    const res = await submitAssignmentWork({
      assessmentId: parsed.data.assessment_id,
      userId: user.id,
      isAdmin: user.role === "admin",
      submissionText: text || null,
      filePath,
      fileName,
      fileSizeBytes,
    });

    refreshAssessmentPaths(parsed.data.assessment_id);
    return {
      ok: true,
      message: `Submission attempt #${res.attemptNumber} uploaded for instructor review.`,
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not submit assignment." };
  }
}

export async function gradeSubmissionAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = gradeSubmissionSchema.safeParse({
    submission_id: formData.get("submission_id") || "",
    assessment_id: formData.get("assessment_id") || "",
    score: formData.get("score"),
    feedback: formData.get("feedback") || "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check marks and feedback." };
  }

  try {
    const res = await gradeAssessmentSubmission({
      submissionId: parsed.data.submission_id,
      assessmentId: parsed.data.assessment_id,
      score: parsed.data.score,
      feedback: parsed.data.feedback || null,
      gradedBy: admin.id,
    });

    refreshAssessmentPaths(parsed.data.assessment_id);
    return {
      ok: true,
      message: res.lessonCompleted
        ? `Grade saved (${res.status}) and linked lesson marked complete.`
        : `Grade saved (${res.status}) and student notified.`,
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save grade." };
  }
}
