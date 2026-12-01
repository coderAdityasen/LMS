import {
  isDbUnavailable,
  isMissingSchemaObject,
  mapAssessment,
  mapAssessmentQuestionAdmin,
  mapAssessmentQuestionPublic,
  mapAssessmentSubmission,
  raiseDb,
} from "@/lib/data/mappers";
import {
  dispatchNotifications,
  resolveAudienceUserIds,
} from "@/lib/data/notifications-repo";
import {
  hasEnrollmentOrPurchase,
  listUserEnrolledCourseIds,
} from "@/lib/data/enrollment-access";
import {
  SUBMISSION_EXTENSIONS,
  removePrivateBucketFile,
  resolvePrivateFileUrl,
  uploadPrivateBucketFile,
} from "@/lib/data/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  AssessmentItem,
  AssessmentQuestionAdmin,
  AssessmentQuestionPublic,
  AssessmentSubmissionItem,
  AssessmentType,
  QuestionBreakdownItem,
  QuestionType,
  SessionUser,
  StudentAssessmentSummaryItem,
  SubmissionStatus,
} from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

const ASSESSMENT_MIGRATION_HINT = "Run supabase/migrations/005_assessments.sql first.";
const SAFE_QUESTION_COLUMNS =
  "id, assessment_id, prompt, question_type, options, points, sort_order, created_at";

function assertAssessmentSchema(error: { message?: string; code?: string } | null) {
  if (isMissingSchemaObject(error)) {
    throw new Error(
      "Assignments & Tests tables are not in the database yet. Run supabase/migrations/005_assessments.sql in the Supabase SQL editor.",
    );
  }
}

async function syncLessonCompletionOnPass(input: {
  userId: string;
  courseId: string;
  lessonId: string | null;
}): Promise<boolean> {
  if (!input.lessonId) return false;
  const admin = createAdminClient();
  const client = admin ?? (await createClient());
  const now = new Date().toISOString();

  const existing = await client
    .from("lesson_progress")
    .select("completed_at, last_position_seconds")
    .eq("user_id", input.userId)
    .eq("lesson_id", input.lessonId)
    .maybeSingle();

  if (isMissingSchemaObject(existing.error) || isDbUnavailable(existing.error)) {
    return false;
  }

  const { error } = await client.from("lesson_progress").upsert(
    {
      user_id: input.userId,
      lesson_id: input.lessonId,
      course_id: input.courseId,
      status: "completed",
      last_position_seconds: Number(existing.data?.last_position_seconds ?? 0),
      completed_at: existing.data?.completed_at ?? now,
      updated_at: now,
    },
    { onConflict: "user_id,lesson_id" },
  );

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) return false;
  raiseDb(error);
  return true;
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

function evaluateQuestion(
  question: AssessmentQuestionAdmin,
  rawAnswer: string | string[] | undefined,
): { breakdown: QuestionBreakdownItem; manualRequired: boolean } {
  const maxPoints = Number(question.points ?? 0);

  if (question.question_type === "mcq") {
    const expected = normalizeToken(
      Array.isArray(question.correct_answer)
        ? question.correct_answer[0] ?? ""
        : question.correct_answer,
    );
    const actual = normalizeToken(Array.isArray(rawAnswer) ? rawAnswer[0] ?? "" : rawAnswer ?? "");
    const correct = Boolean(expected) && actual === expected;
    return {
      breakdown: {
        question_id: question.id,
        awarded_points: correct ? maxPoints : 0,
        max_points: maxPoints,
        is_correct: correct,
      },
      manualRequired: false,
    };
  }

  if (question.question_type === "multi_select") {
    const expectedArr = (
      Array.isArray(question.correct_answer)
        ? question.correct_answer
        : String(question.correct_answer ?? "")
            .split("|")
            .map((v) => v.trim())
    )
      .map(normalizeToken)
      .filter(Boolean)
      .sort();

    const actualArr = (
      Array.isArray(rawAnswer)
        ? rawAnswer
        : typeof rawAnswer === "string" && rawAnswer.trim()
        ? [rawAnswer]
        : []
    )
      .map(normalizeToken)
      .filter(Boolean)
      .sort();

    const correct =
      expectedArr.length > 0 &&
      expectedArr.length === actualArr.length &&
      expectedArr.every((val, idx) => val === actualArr[idx]);

    return {
      breakdown: {
        question_id: question.id,
        awarded_points: correct ? maxPoints : 0,
        max_points: maxPoints,
        is_correct: correct,
      },
      manualRequired: false,
    };
  }

  // short_answer: auto-grade if accepted answer(s) provided with `|`; otherwise require manual review
  const expectedText = Array.isArray(question.correct_answer)
    ? question.correct_answer.join("|")
    : String(question.correct_answer ?? "");
  const accepted = expectedText
    .split("|")
    .map(normalizeToken)
    .filter(Boolean);

  if (accepted.length === 0) {
    return {
      breakdown: {
        question_id: question.id,
        awarded_points: 0,
        max_points: maxPoints,
        is_correct: null,
      },
      manualRequired: true,
    };
  }

  const actualText = normalizeToken(
    Array.isArray(rawAnswer) ? rawAnswer.join(" ") : rawAnswer ?? "",
  );
  const correct = Boolean(actualText) && accepted.includes(actualText);
  return {
    breakdown: {
      question_id: question.id,
      awarded_points: correct ? maxPoints : 0,
      max_points: maxPoints,
      is_correct: correct,
    },
    manualRequired: false,
  };
}

/** Uploads an assignment deliverable to the private course-submissions bucket. */
export async function storeSubmissionFile(
  userId: string,
  file: File,
): Promise<{ filePath: string; fileName: string; fileSizeBytes: number }> {
  return uploadPrivateBucketFile({
    bucket: "course-submissions",
    scopeKey: userId,
    file,
    maxBytes: 25 * 1024 * 1024,
    allowedExtensions: SUBMISSION_EXTENSIONS,
    migrationHint: ASSESSMENT_MIGRATION_HINT,
  });
}

/** Lists published assessments accessible to the learner alongside attempts, marks, and pass status. */
export async function listStudentAssessments(
  userId: string,
  isAdmin = false,
): Promise<{ items: StudentAssessmentSummaryItem[]; supported: boolean }> {
  const supabase = await createClient();
  const [assessmentsRes, enrolledIds] = await Promise.all([
    supabase
      .from("assessments")
      .select("*, courses(title), course_pdfs(title)")
      .eq("is_published", true)
      .order("due_at", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false }),
    isAdmin ? Promise.resolve(new Set<string>()) : listUserEnrolledCourseIds(userId),
  ]);

  if (isMissingSchemaObject(assessmentsRes.error) || isDbUnavailable(assessmentsRes.error)) {
    return { items: [], supported: false };
  }
  raiseDb(assessmentsRes.error);

  const visible = (assessmentsRes.data ?? [])
    .map((row) => mapAssessment(row as Record<string, unknown>))
    .filter((item) => isAdmin || enrolledIds.has(item.course_id));

  if (visible.length === 0) {
    return { items: [], supported: true };
  }

  const assessmentIds = visible.map((item) => item.id);
  const [questionsRes, submissionsRes] = await Promise.all([
    supabase
      .from("assessment_questions")
      .select("assessment_id")
      .in("assessment_id", assessmentIds),
    supabase
      .from("assessment_submissions")
      .select("*")
      .eq("user_id", userId)
      .in("assessment_id", assessmentIds)
      .order("submitted_at", { ascending: false }),
  ]);

  const questionCounts = new Map<string, number>();
  if (!questionsRes.error) {
    for (const row of questionsRes.data ?? []) {
      const aid = String(row.assessment_id);
      questionCounts.set(aid, (questionCounts.get(aid) ?? 0) + 1);
    }
  }

  const subsByAssessment = new Map<string, AssessmentSubmissionItem[]>();
  if (!submissionsRes.error) {
    for (const row of submissionsRes.data ?? []) {
      const sub = mapAssessmentSubmission(row as Record<string, unknown>);
      const list = subsByAssessment.get(sub.assessment_id) ?? [];
      list.push(sub);
      subsByAssessment.set(sub.assessment_id, list);
    }
  }

  const items: StudentAssessmentSummaryItem[] = visible.map((item) => {
    const subs = subsByAssessment.get(item.id) ?? [];
    const scored = subs
      .map((s) => s.score)
      .filter((s): s is number => typeof s === "number");
    const bestScore = scored.length > 0 ? Math.max(...scored) : null;
    const hasPassed = subs.some((s) => s.status === "passed");
    return {
      ...item,
      question_count: questionCounts.get(item.id) ?? 0,
      attempts_count: subs.length,
      best_score: bestScore,
      has_passed: hasPassed,
      latest_submission: subs[0] ?? null,
    };
  });

  return { items, supported: true };
}

/** Lists published assessments and pass state for a single enrolled course (used on syllabus & player). */
export async function listCourseAssessmentsForStudent(
  userId: string,
  courseId: string,
  isAdmin = false,
): Promise<{ items: StudentAssessmentSummaryItem[]; supported: boolean }> {
  const { items, supported } = await listStudentAssessments(userId, isAdmin);
  return {
    items: items.filter((item) => item.course_id === courseId),
    supported,
  };
}

/** Loads one assessment, public questions (without answer key), and the learner's attempt history. */
export async function getStudentAssessmentDetail(
  assessmentId: string,
  userId: string,
  isAdmin = false,
): Promise<
  | { ok: false; reason: "missing" | "forbidden"; supported: boolean }
  | {
      ok: true;
      supported: true;
      assessment: AssessmentItem;
      questions: AssessmentQuestionPublic[];
      submissions: AssessmentSubmissionItem[];
      hasPassed: boolean;
      bestScore: number | null;
    }
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assessments")
    .select("*, courses(title), course_pdfs(title)")
    .eq("id", assessmentId)
    .maybeSingle();

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { ok: false, reason: "missing", supported: false };
  }
  raiseDb(error);
  if (!data) return { ok: false, reason: "missing", supported: true };

  const assessment = mapAssessment(data as Record<string, unknown>);
  if (!assessment.is_published && !isAdmin) {
    return { ok: false, reason: "missing", supported: true };
  }

  const allowed = isAdmin || (await hasEnrollmentOrPurchase(userId, assessment.course_id));
  if (!allowed) {
    return { ok: false, reason: "forbidden", supported: true };
  }

  const [questionsRes, submissionsRes] = await Promise.all([
    supabase
      .from("assessment_questions")
      .select(SAFE_QUESTION_COLUMNS)
      .eq("assessment_id", assessmentId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("assessment_submissions")
      .select("*")
      .eq("assessment_id", assessmentId)
      .eq("user_id", userId)
      .order("submitted_at", { ascending: false }),
  ]);

  if (questionsRes.error && !isMissingSchemaObject(questionsRes.error)) {
    raiseDb(questionsRes.error);
  }
  if (submissionsRes.error && !isMissingSchemaObject(submissionsRes.error)) {
    raiseDb(submissionsRes.error);
  }

  const questions = (questionsRes.data ?? []).map((row) =>
    mapAssessmentQuestionPublic(row as Record<string, unknown>),
  );
  const submissions = (submissionsRes.data ?? []).map((row) =>
    mapAssessmentSubmission(row as Record<string, unknown>),
  );
  const scored = submissions
    .map((s) => s.score)
    .filter((s): s is number => typeof s === "number");

  return {
    ok: true,
    supported: true,
    assessment: { ...assessment, question_count: questions.length },
    questions,
    submissions,
    hasPassed: submissions.some((s) => s.status === "passed"),
    bestScore: scored.length > 0 ? Math.max(...scored) : null,
  };
}

/** Lists all assessments across all courses for the admin console. */
export async function listAllAssessments(): Promise<{
  items: AssessmentItem[];
  supported: boolean;
}> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const { data, error } = await supabase
    .from("assessments")
    .select("*, courses(title), course_pdfs(title)")
    .order("created_at", { ascending: false });

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { items: [], supported: false };
  }
  raiseDb(error);

  const items = (data ?? []).map((row) => mapAssessment(row as Record<string, unknown>));
  if (items.length === 0) return { items: [], supported: true };

  const ids = items.map((i) => i.id);
  const [questionsRes, submissionsRes] = await Promise.all([
    supabase.from("assessment_questions").select("assessment_id").in("assessment_id", ids),
    supabase.from("assessment_submissions").select("assessment_id, status").in("assessment_id", ids),
  ]);

  const qCounts = new Map<string, number>();
  for (const row of questionsRes.data ?? []) {
    const aid = String(row.assessment_id);
    qCounts.set(aid, (qCounts.get(aid) ?? 0) + 1);
  }

  const sCounts = new Map<string, { total: number; pending: number }>();
  for (const row of submissionsRes.data ?? []) {
    const aid = String(row.assessment_id);
    const cur = sCounts.get(aid) ?? { total: 0, pending: 0 };
    cur.total += 1;
    if (row.status === "submitted") cur.pending += 1;
    sCounts.set(aid, cur);
  }

  return {
    items: items.map((item) => ({
      ...item,
      question_count: qCounts.get(item.id) ?? 0,
      submission_count: sCounts.get(item.id)?.total ?? 0,
      pending_count: sCounts.get(item.id)?.pending ?? 0,
    })),
    supported: true,
  };
}

/** Loads full admin assessment detail including question answer keys and learner submissions. */
export async function getAdminAssessmentDetail(assessmentId: string): Promise<{
  assessment: AssessmentItem | null;
  questions: AssessmentQuestionAdmin[];
  submissions: AssessmentSubmissionItem[];
  supported: boolean;
}> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const { data, error } = await supabase
    .from("assessments")
    .select("*, courses(title), course_pdfs(title)")
    .eq("id", assessmentId)
    .maybeSingle();

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { assessment: null, questions: [], submissions: [], supported: false };
  }
  raiseDb(error);
  if (!data) {
    return { assessment: null, questions: [], submissions: [], supported: true };
  }

  const assessment = mapAssessment(data as Record<string, unknown>);

  const [questionsRes, submissionsRes, authList] = await Promise.all([
    supabase
      .from("assessment_questions")
      .select("*")
      .eq("assessment_id", assessmentId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("assessment_submissions")
      .select("*, profiles!assessment_submissions_user_id_fkey(full_name)")
      .eq("assessment_id", assessmentId)
      .order("submitted_at", { ascending: false }),
    admin ? admin.auth.admin.listUsers({ perPage: 500 }) : Promise.resolve({ data: { users: [] } }),
  ]);

  raiseDb(questionsRes.error);
  raiseDb(submissionsRes.error);

  const emails = new Map((authList?.data?.users ?? []).map((u) => [u.id, u.email ?? ""]));
  const questions = (questionsRes.data ?? []).map((row) =>
    mapAssessmentQuestionAdmin(row as Record<string, unknown>),
  );
  const submissions = (submissionsRes.data ?? []).map((row) => {
    const rec = row as Record<string, unknown>;
    const mapped = mapAssessmentSubmission(rec);
    const prof = Array.isArray(rec.profiles)
      ? (rec.profiles[0] as { full_name?: string | null } | undefined)
      : (rec.profiles as { full_name?: string | null } | null | undefined);
    return {
      ...mapped,
      student_name: prof?.full_name || "Learner",
      student_email: emails.get(mapped.user_id) || "",
    };
  });

  return {
    assessment: {
      ...assessment,
      question_count: questions.length,
      submission_count: submissions.length,
      pending_count: submissions.filter((s) => s.status === "submitted").length,
    },
    questions,
    submissions,
    supported: true,
  };
}

/** Creates a quiz or assignment and optionally notifies enrolled learners. */
export async function createAssessment(input: {
  courseId: string;
  lessonId: string | null;
  title: string;
  type: AssessmentType;
  instructions: string | null;
  dueAt: string | null;
  maxScore: number;
  passingScore: number;
  timeLimitMinutes: number | null;
  isPublished: boolean;
  notifyStudents: boolean;
  createdBy: string;
}): Promise<{ id: string; notifiedCount: number }> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const id = crypto.randomUUID();

  const { error } = await supabase.from("assessments").insert({
    id,
    course_id: input.courseId,
    lesson_id: input.lessonId,
    title: input.title,
    type: input.type,
    instructions: input.instructions,
    due_at: input.dueAt,
    max_score: input.maxScore,
    passing_score: input.passingScore,
    time_limit_minutes: input.timeLimitMinutes,
    is_published: input.isPublished,
    created_by: input.createdBy,
  });

  assertAssessmentSchema(error);
  raiseDb(error);

  let notifiedCount = 0;
  if (input.isPublished && input.notifyStudents) {
    const userIds = await resolveAudienceUserIds(input.courseId);
    const label = input.type === "quiz" ? "New quiz" : "New assignment";
    const dueSummary = input.dueAt ? `Due ${formatDateTime(input.dueAt)}` : "Available now";
    notifiedCount = await dispatchNotifications({
      userIds,
      type: input.dueAt ? "deadline" : "new_content",
      title: `${label}: ${input.title}`,
      message: `${dueSummary} · Passing score ${input.passingScore}/${input.maxScore}`,
      href: `/dashboard/assessments/${id}`,
    });
  }

  return { id, notifiedCount };
}

/** Toggles published status of an assessment. */
export async function toggleAssessmentPublished(id: string, isPublished: boolean): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { error } = await supabase
    .from("assessments")
    .update({ is_published: isPublished })
    .eq("id", id);
  assertAssessmentSchema(error);
  raiseDb(error);
}

/** Deletes an assessment and removes any uploaded submission deliverables from storage. */
export async function deleteAssessment(id: string): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const { data: subs } = await supabase
    .from("assessment_submissions")
    .select("file_path")
    .eq("assessment_id", id);

  for (const row of subs ?? []) {
    await removePrivateBucketFile("course-submissions", String(row.file_path ?? ""));
  }

  const { error } = await supabase.from("assessments").delete().eq("id", id);
  if (isMissingSchemaObject(error)) return;
  raiseDb(error);
}

/** Adds a question to an assessment's quiz bank. */
export async function addAssessmentQuestion(input: {
  assessmentId: string;
  prompt: string;
  questionType: QuestionType;
  options: string[];
  correctAnswer: string | string[];
  points: number;
  sortOrder: number;
}): Promise<{ id: string }> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const id = crypto.randomUUID();

  const { error } = await supabase.from("assessment_questions").insert({
    id,
    assessment_id: input.assessmentId,
    prompt: input.prompt,
    question_type: input.questionType,
    options: input.options,
    correct_answer: input.correctAnswer,
    points: input.points,
    sort_order: input.sortOrder,
  });

  assertAssessmentSchema(error);
  raiseDb(error);
  return { id };
}

/** Deletes a question from an assessment. */
export async function deleteAssessmentQuestion(questionId: string): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { error } = await supabase.from("assessment_questions").delete().eq("id", questionId);
  if (isMissingSchemaObject(error)) return;
  raiseDb(error);
}

/** Grades a learner's quiz attempt server-side and auto-completes linked lesson_progress on pass. */
export async function submitQuizAttempt(input: {
  assessmentId: string;
  userId: string;
  isAdmin: boolean;
  answers: Record<string, string | string[]>;
}): Promise<{
  submissionId: string;
  status: SubmissionStatus;
  score: number | null;
  maxScore: number;
  passingScore: number;
  lessonCompleted: boolean;
}> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const { data: rawAssessment, error: aErr } = await supabase
    .from("assessments")
    .select("*, courses(title)")
    .eq("id", input.assessmentId)
    .maybeSingle();

  assertAssessmentSchema(aErr);
  raiseDb(aErr);
  if (!rawAssessment) throw new Error("Assessment not found.");

  const assessment = mapAssessment(rawAssessment as Record<string, unknown>);
  if (assessment.type !== "quiz") {
    throw new Error("This assessment is an assignment and accepts text/file submissions.");
  }
  if (!assessment.is_published && !input.isAdmin) {
    throw new Error("This quiz is not currently published.");
  }

  const allowed =
    input.isAdmin || (await hasEnrollmentOrPurchase(input.userId, assessment.course_id));
  if (!allowed) {
    throw new Error("Enroll in the course before attempting this quiz.");
  }

  const [questionsRes, attemptsRes] = await Promise.all([
    supabase
      .from("assessment_questions")
      .select("*")
      .eq("assessment_id", assessment.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("assessment_submissions")
      .select("id", { count: "exact", head: true })
      .eq("assessment_id", assessment.id)
      .eq("user_id", input.userId),
  ]);

  raiseDb(questionsRes.error);
  const questions = (questionsRes.data ?? []).map((row) =>
    mapAssessmentQuestionAdmin(row as Record<string, unknown>),
  );
  if (questions.length === 0) {
    throw new Error("This quiz has no questions yet. Please check back later.");
  }

  const breakdowns: QuestionBreakdownItem[] = [];
  let manualRequired = false;
  let earnedPoints = 0;
  let totalQuestionPoints = 0;

  for (const question of questions) {
    const res = evaluateQuestion(question, input.answers[question.id]);
    breakdowns.push(res.breakdown);
    earnedPoints += res.breakdown.awarded_points;
    totalQuestionPoints += res.breakdown.max_points;
    if (res.manualRequired) manualRequired = true;
  }

  let status: SubmissionStatus = "submitted";
  let finalScore: number | null = null;
  let gradedAt: string | null = null;

  if (!manualRequired && totalQuestionPoints > 0) {
    finalScore = Math.round((earnedPoints / totalQuestionPoints) * assessment.max_score * 100) / 100;
    status = finalScore >= assessment.passing_score ? "passed" : "failed";
    gradedAt = new Date().toISOString();
  }

  const attemptNumber = (attemptsRes.count ?? 0) + 1;
  const submissionId = crypto.randomUUID();
  const { error: insertErr } = await supabase.from("assessment_submissions").insert({
    id: submissionId,
    assessment_id: assessment.id,
    user_id: input.userId,
    attempt_number: attemptNumber,
    answers: input.answers,
    grading_breakdown: breakdowns,
    score: finalScore,
    max_score_snapshot: assessment.max_score,
    status,
    feedback:
      status === "passed"
        ? `Passed! You scored ${finalScore}/${assessment.max_score}.`
        : status === "failed"
        ? `Scored ${finalScore}/${assessment.max_score}. Passing score is ${assessment.passing_score}. Review the feedback and try again.`
        : "Submitted for instructor review of open-ended response(s).",
    graded_at: gradedAt,
  });

  raiseDb(insertErr);

  let lessonCompleted = false;
  if (status === "passed" && assessment.lesson_id) {
    lessonCompleted = await syncLessonCompletionOnPass({
      userId: input.userId,
      courseId: assessment.course_id,
      lessonId: assessment.lesson_id,
    });
  }

  return {
    submissionId,
    status,
    score: finalScore,
    maxScore: assessment.max_score,
    passingScore: assessment.passing_score,
    lessonCompleted,
  };
}

/** Records a student assignment submission (text and/or file deliverable) for instructor grading. */
export async function submitAssignmentWork(input: {
  assessmentId: string;
  userId: string;
  isAdmin: boolean;
  submissionText: string | null;
  filePath: string | null;
  fileName: string | null;
  fileSizeBytes: number | null;
}): Promise<{ submissionId: string; attemptNumber: number }> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const { data: rawAssessment, error: aErr } = await supabase
    .from("assessments")
    .select("*, courses(title)")
    .eq("id", input.assessmentId)
    .maybeSingle();

  assertAssessmentSchema(aErr);
  raiseDb(aErr);
  if (!rawAssessment) throw new Error("Assignment not found.");

  const assessment = mapAssessment(rawAssessment as Record<string, unknown>);
  if (!assessment.is_published && !input.isAdmin) {
    throw new Error("This assignment is not currently published.");
  }

  const allowed =
    input.isAdmin || (await hasEnrollmentOrPurchase(input.userId, assessment.course_id));
  if (!allowed) {
    throw new Error("Enroll in the course before submitting this assignment.");
  }

  const { count } = await supabase
    .from("assessment_submissions")
    .select("id", { count: "exact", head: true })
    .eq("assessment_id", assessment.id)
    .eq("user_id", input.userId);

  const attemptNumber = (count ?? 0) + 1;
  const submissionId = crypto.randomUUID();
  const { error: insertErr } = await supabase.from("assessment_submissions").insert({
    id: submissionId,
    assessment_id: assessment.id,
    user_id: input.userId,
    attempt_number: attemptNumber,
    submission_text: input.submissionText,
    file_path: input.filePath,
    file_name: input.fileName,
    file_size_bytes: input.fileSizeBytes,
    max_score_snapshot: assessment.max_score,
    status: "submitted",
  });

  raiseDb(insertErr);
  return { submissionId, attemptNumber };
}

/** Saves instructor marks & feedback, updates pass/fail status, syncs lesson completion, and notifies learner. */
export async function gradeAssessmentSubmission(input: {
  submissionId: string;
  assessmentId: string;
  score: number;
  feedback: string | null;
  gradedBy: string;
}): Promise<{ status: SubmissionStatus; lessonCompleted: boolean }> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const [assessmentRes, submissionRes] = await Promise.all([
    supabase.from("assessments").select("*").eq("id", input.assessmentId).maybeSingle(),
    supabase
      .from("assessment_submissions")
      .select("*")
      .eq("id", input.submissionId)
      .eq("assessment_id", input.assessmentId)
      .maybeSingle(),
  ]);

  assertAssessmentSchema(assessmentRes.error);
  raiseDb(assessmentRes.error);
  raiseDb(submissionRes.error);
  if (!assessmentRes.data || !submissionRes.data) {
    throw new Error("Submission or assessment not found.");
  }

  const assessment = mapAssessment(assessmentRes.data as Record<string, unknown>);
  if (input.score > assessment.max_score) {
    throw new Error(`Score cannot exceed ${assessment.max_score}.`);
  }

  const nextStatus: SubmissionStatus =
    input.score >= assessment.passing_score ? "passed" : "failed";

  const { error: updateErr } = await supabase
    .from("assessment_submissions")
    .update({
      score: input.score,
      max_score_snapshot: assessment.max_score,
      status: nextStatus,
      feedback: input.feedback,
      graded_by: input.gradedBy,
      graded_at: new Date().toISOString(),
    })
    .eq("id", input.submissionId);

  raiseDb(updateErr);

  const studentUserId = String(submissionRes.data.user_id);
  let lessonCompleted = false;
  if (nextStatus === "passed" && assessment.lesson_id) {
    lessonCompleted = await syncLessonCompletionOnPass({
      userId: studentUserId,
      courseId: assessment.course_id,
      lessonId: assessment.lesson_id,
    });
  }

  await dispatchNotifications({
    userIds: [studentUserId],
    type: "announcement",
    title: `Graded (${nextStatus === "passed" ? "Passed" : "Needs Retry"}): ${assessment.title}`,
    message: `Marks awarded: ${input.score}/${assessment.max_score}${input.feedback ? ` · ${input.feedback}` : ""}`,
    href: `/dashboard/assessments/${assessment.id}`,
  });

  return { status: nextStatus, lessonCompleted };
}

/** Authorizes download access for an assignment deliverable (owner or admin) and resolves signed URL. */
export async function getSubmissionDownloadUrl(submissionId: string, user: SessionUser) {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const { data, error } = await supabase
    .from("assessment_submissions")
    .select("*")
    .eq("id", submissionId)
    .maybeSingle();

  if (isMissingSchemaObject(error)) return { ok: false as const, reason: "missing" as const };
  raiseDb(error);
  if (!data) return { ok: false as const, reason: "missing" as const };

  const submission = mapAssessmentSubmission(data as Record<string, unknown>);
  if (!submission.file_path) {
    return { ok: false as const, reason: "missing" as const };
  }
  if (user.role !== "admin" && submission.user_id !== user.id) {
    return { ok: false as const, reason: "forbidden" as const };
  }

  const url = await resolvePrivateFileUrl({
    bucket: "course-submissions",
    filePath: submission.file_path,
    fileName: submission.file_name,
  });
  if (!url) return { ok: false as const, reason: "missing" as const };

  return { ok: true as const, url, submission };
}

/** Returns published assessments with due_at for schedule calendars and overview updates. */
export async function listStudentAssessmentDeadlines(userId: string): Promise<{
  items: AssessmentItem[];
  supported: boolean;
}> {
  const { items, supported } = await listStudentAssessments(userId, false);
  return {
    items: items.filter((item) => Boolean(item.due_at)),
    supported,
  };
}
