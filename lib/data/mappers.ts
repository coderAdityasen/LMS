import type {
  AnnouncementCategory,
  AnnouncementItem,
  AssessmentItem,
  AssessmentQuestionAdmin,
  AssessmentQuestionPublic,
  AssessmentSubmissionItem,
  AssessmentType,
  BundleCourseSummary,
  BundleItem,
  CertificateCompletionMeta,
  CertificateItem,
  CompletionMode,
  Course,
  CourseMetadata,
  CoursePdf,
  LessonProgressRecord,
  LessonProgressStatus,
  LessonType,
  Level,
  LiveClass,
  LiveClassStatus,
  NotificationItem,
  NotificationType,
  PaymentStatus,
  Purchase,
  PurchaseItemType,
  QuestionBreakdownItem,
  QuestionType,
  ResourceItem,
  ResourceType,
  SubmissionStatus,
} from "@/lib/types";

const levels: Level[] = ["Beginner", "Intermediate", "Advanced"];

export function normalizeMetadata(value: unknown): CourseMetadata {
  const raw = value && typeof value === "object" ? (value as Partial<CourseMetadata>) : {};
  const level = levels.includes(raw.level as Level) ? (raw.level as Level) : "Beginner";
  return {
    subtitle: raw.subtitle ?? "",
    partner: raw.partner ?? "Eminence Career Solution",
    instructor_name: raw.instructor_name ?? "Eminence Instructor",
    instructor_title: raw.instructor_title ?? "Instructor",
    instructor_bio: raw.instructor_bio ?? "",
    level,
    rating: Number(raw.rating ?? 0),
    review_count: Number(raw.review_count ?? 0),
    enrolled_count: Number(raw.enrolled_count ?? 0),
    duration_label: raw.duration_label ?? "Self-paced",
    skills: Array.isArray(raw.skills) ? raw.skills.map(String) : [],
    category: raw.category ?? "General",
    language: raw.language ?? "English",
    learning_points: Array.isArray(raw.learning_points) ? raw.learning_points.map(String) : [],
  };
}

export function mapCourse(row: Record<string, unknown>): Course {
  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    description: row.description == null ? null : String(row.description),
    thumbnail_url: row.thumbnail_url == null ? null : String(row.thumbnail_url),
    price: Number(row.price ?? 0),
    is_published: Boolean(row.is_published),
    created_by: row.created_by == null ? null : String(row.created_by),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
    metadata: normalizeMetadata(row.metadata),
  };
}

export function mapPdf(row: Record<string, unknown>): CoursePdf {
  const rawType = row.lesson_type;
  const lesson_type: LessonType =
    rawType === "video" || rawType === "hybrid" || rawType === "pdf" ? rawType : "pdf";
  const rawMode = row.completion_mode;
  const completion_mode: CompletionMode =
    rawMode === "assessment" || rawMode === "manual" ? rawMode : "manual";

  return {
    id: String(row.id),
    course_id: String(row.course_id),
    title: String(row.title ?? ""),
    file_path: String(row.file_path ?? ""),
    sort_order: Number(row.sort_order ?? 0),
    module_title: String(row.module_title ?? "Lessons"),
    summary: row.summary == null ? null : String(row.summary),
    lesson_type,
    video_url: row.video_url == null ? null : String(row.video_url),
    duration_seconds: row.duration_seconds == null ? null : Number(row.duration_seconds),
    completion_mode,
    passing_score: Number(row.passing_score ?? 70),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export function mapLessonProgress(row: Record<string, unknown>): LessonProgressRecord {
  const status: LessonProgressStatus = row.status === "completed" ? "completed" : "in_progress";
  return {
    lesson_id: String(row.lesson_id),
    course_id: String(row.course_id),
    status,
    last_position_seconds: Number(row.last_position_seconds ?? 0),
    completed_at: row.completed_at == null ? null : String(row.completed_at),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

function readRelationTitle(field: unknown, fallback: string): string {
  if (!field) return fallback;
  if (Array.isArray(field)) {
    const first = field[0] as { title?: unknown } | undefined;
    return first?.title ? String(first.title) : fallback;
  }
  const obj = field as { title?: unknown };
  return obj.title ? String(obj.title) : fallback;
}

function readCourseTitle(coursesField: unknown): string {
  return readRelationTitle(coursesField, "All Courses");
}

export function mapLiveClass(row: Record<string, unknown>): LiveClass {
  const rawStatus = row.status;
  const status: LiveClassStatus =
    rawStatus === "live" || rawStatus === "completed" || rawStatus === "cancelled" || rawStatus === "scheduled"
      ? rawStatus
      : "scheduled";

  return {
    id: String(row.id),
    course_id: row.course_id == null ? null : String(row.course_id),
    course_title: readCourseTitle(row.courses),
    title: String(row.title ?? ""),
    description: row.description == null ? null : String(row.description),
    teacher_name: String(row.teacher_name ?? ""),
    teacher_title: row.teacher_title == null ? null : String(row.teacher_title),
    starts_at: String(row.starts_at ?? new Date().toISOString()),
    duration_minutes: Number(row.duration_minutes ?? 60),
    zoom_meeting_number: row.zoom_meeting_number == null ? null : String(row.zoom_meeting_number),
    zoom_join_url: row.zoom_join_url == null ? null : String(row.zoom_join_url),
    zoom_passcode: row.zoom_passcode == null ? null : String(row.zoom_passcode),
    recording_url: row.recording_url == null ? null : String(row.recording_url),
    status,
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export function mapAnnouncement(row: Record<string, unknown>): AnnouncementItem {
  const rawCat = row.category;
  const category: AnnouncementCategory =
    rawCat === "new_content" || rawCat === "deadline" || rawCat === "announcement"
      ? rawCat
      : "announcement";

  return {
    id: String(row.id),
    course_id: row.course_id == null ? null : String(row.course_id),
    course_title: readCourseTitle(row.courses),
    title: String(row.title ?? ""),
    body: String(row.body ?? ""),
    category,
    due_at: row.due_at == null ? null : String(row.due_at),
    href: row.href == null ? null : String(row.href),
    published_at: String(row.published_at ?? new Date().toISOString()),
  };
}

export function mapNotification(row: Record<string, unknown>): NotificationItem {
  const rawType = row.type;
  const type: NotificationType =
    rawType === "live_class" ||
    rawType === "deadline" ||
    rawType === "new_content" ||
    rawType === "reminder" ||
    rawType === "announcement"
      ? rawType
      : "announcement";

  return {
    id: String(row.id),
    user_id: String(row.user_id),
    type,
    title: String(row.title ?? ""),
    message: String(row.message ?? ""),
    href: row.href == null ? null : String(row.href),
    is_read: Boolean(row.is_read),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export function mapResource(row: Record<string, unknown>): ResourceItem {
  const rawType = row.resource_type;
  const resource_type: ResourceType =
    rawType === "pdf" || rawType === "ebook" || rawType === "practice_sheet" || rawType === "notes"
      ? rawType
      : "notes";

  return {
    id: String(row.id),
    course_id: row.course_id == null ? null : String(row.course_id),
    course_title: readCourseTitle(row.courses),
    subject: String(row.subject ?? "General"),
    resource_type,
    title: String(row.title ?? ""),
    description: row.description == null ? null : String(row.description),
    file_path: String(row.file_path ?? ""),
    file_name: row.file_name == null ? null : String(row.file_name),
    file_size_bytes: row.file_size_bytes == null ? null : Number(row.file_size_bytes),
    is_free: Boolean(row.is_free),
    price: Number(row.price ?? 0),
    is_published: row.is_published === undefined ? true : Boolean(row.is_published),
    download_count: Number(row.download_count ?? 0),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export function mapAssessment(row: Record<string, unknown>): AssessmentItem {
  const type: AssessmentType = row.type === "assignment" ? "assignment" : "quiz";
  const lessonTitle = row.course_pdfs ? readRelationTitle(row.course_pdfs, "") : "";
  return {
    id: String(row.id),
    course_id: String(row.course_id),
    course_title: readCourseTitle(row.courses),
    lesson_id: row.lesson_id == null ? null : String(row.lesson_id),
    lesson_title: lessonTitle || null,
    title: String(row.title ?? ""),
    type,
    instructions: row.instructions == null ? null : String(row.instructions),
    due_at: row.due_at == null ? null : String(row.due_at),
    max_score: Number(row.max_score ?? 100),
    passing_score: Number(row.passing_score ?? 70),
    time_limit_minutes: row.time_limit_minutes == null ? null : Number(row.time_limit_minutes),
    is_published: Boolean(row.is_published),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export function mapAssessmentQuestionPublic(
  row: Record<string, unknown>,
): AssessmentQuestionPublic {
  const rawType = row.question_type;
  const question_type: QuestionType =
    rawType === "multi_select" || rawType === "short_answer" || rawType === "mcq"
      ? rawType
      : "mcq";
  const options = Array.isArray(row.options) ? row.options.map(String) : [];

  return {
    id: String(row.id),
    assessment_id: String(row.assessment_id),
    prompt: String(row.prompt ?? ""),
    question_type,
    options,
    points: Number(row.points ?? 10),
    sort_order: Number(row.sort_order ?? 0),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export function mapAssessmentQuestionAdmin(
  row: Record<string, unknown>,
): AssessmentQuestionAdmin {
  const base = mapAssessmentQuestionPublic(row);
  const rawAnswer = row.correct_answer;
  const correct_answer = Array.isArray(rawAnswer)
    ? rawAnswer.map(String)
    : rawAnswer == null
    ? ""
    : String(rawAnswer);

  return {
    ...base,
    correct_answer,
  };
}

export function mapAssessmentSubmission(
  row: Record<string, unknown>,
): AssessmentSubmissionItem {
  const rawStatus = row.status;
  const status: SubmissionStatus =
    rawStatus === "graded" ||
    rawStatus === "passed" ||
    rawStatus === "failed" ||
    rawStatus === "submitted"
      ? rawStatus
      : "submitted";

  const rawAnswers =
    row.answers && typeof row.answers === "object" && !Array.isArray(row.answers)
      ? (row.answers as Record<string, string | string[]>)
      : null;

  const rawBreakdown = Array.isArray(row.grading_breakdown)
    ? (row.grading_breakdown as QuestionBreakdownItem[])
    : null;

  return {
    id: String(row.id),
    assessment_id: String(row.assessment_id),
    user_id: String(row.user_id),
    attempt_number: Number(row.attempt_number ?? 1),
    answers: rawAnswers,
    grading_breakdown: rawBreakdown,
    file_path: row.file_path == null ? null : String(row.file_path),
    file_name: row.file_name == null ? null : String(row.file_name),
    file_size_bytes: row.file_size_bytes == null ? null : Number(row.file_size_bytes),
    submission_text: row.submission_text == null ? null : String(row.submission_text),
    score: row.score == null ? null : Number(row.score),
    max_score_snapshot: row.max_score_snapshot == null ? null : Number(row.max_score_snapshot),
    status,
    feedback: row.feedback == null ? null : String(row.feedback),
    graded_by: row.graded_by == null ? null : String(row.graded_by),
    submitted_at: String(row.submitted_at ?? new Date().toISOString()),
    graded_at: row.graded_at == null ? null : String(row.graded_at),
  };
}

export function mapBundle(row: Record<string, unknown>): BundleItem {
  const rawCourses = Array.isArray(row.bundle_courses) ? row.bundle_courses : [];
  const courses: BundleCourseSummary[] = [];
  for (const entry of rawCourses) {
    const rec = entry as { courses?: Record<string, unknown> | Record<string, unknown>[] | null };
    const c = Array.isArray(rec.courses) ? rec.courses[0] : rec.courses;
    if (!c) continue;
    const meta = normalizeMetadata(c.metadata);
    courses.push({
      id: String(c.id),
      title: String(c.title ?? "Course"),
      thumbnail_url: c.thumbnail_url == null ? null : String(c.thumbnail_url),
      price: Number(c.price ?? 0),
      category: meta.category,
      partner: meta.partner,
      duration_label: meta.duration_label,
      level: meta.level,
    });
  }

  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    slug: String(row.slug ?? row.id),
    description: row.description == null ? null : String(row.description),
    thumbnail_url: row.thumbnail_url == null ? null : String(row.thumbnail_url),
    price: Number(row.price ?? 0),
    compare_at_price: row.compare_at_price == null ? null : Number(row.compare_at_price),
    includes_live_classes: Boolean(row.includes_live_classes),
    includes_recordings: row.includes_recordings === undefined ? true : Boolean(row.includes_recordings),
    includes_resources: row.includes_resources === undefined ? true : Boolean(row.includes_resources),
    is_published: Boolean(row.is_published),
    created_at: String(row.created_at ?? new Date().toISOString()),
    courses,
  };
}

export function mapCertificate(row: Record<string, unknown>): CertificateItem {
  const rawMeta =
    row.completion_meta && typeof row.completion_meta === "object"
      ? (row.completion_meta as Partial<CertificateCompletionMeta>)
      : {};

  return {
    id: String(row.id),
    user_id: String(row.user_id),
    course_id: String(row.course_id),
    certificate_code: String(row.certificate_code ?? ""),
    issued_at: String(row.issued_at ?? new Date().toISOString()),
    completion_meta: {
      student_name: String(rawMeta.student_name ?? "Learner"),
      course_title: String(rawMeta.course_title ?? "Course"),
      partner: String(rawMeta.partner ?? "Eminence Career Solution"),
      instructor_name: String(rawMeta.instructor_name ?? "Eminence Instructor"),
      lessons_completed: Number(rawMeta.lessons_completed ?? 0),
      total_lessons: Number(rawMeta.total_lessons ?? 0),
      assessments_passed: Number(rawMeta.assessments_passed ?? 0),
      total_assessments: Number(rawMeta.total_assessments ?? 0),
    },
  };
}

export function mapPurchase(row: Record<string, unknown>): Purchase {
  const rawType = row.item_type;
  const item_type: PurchaseItemType =
    rawType === "bundle" || rawType === "resource" ? rawType : "course";
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    item_type,
    course_id: row.course_id == null ? null : String(row.course_id),
    bundle_id: row.bundle_id == null ? null : String(row.bundle_id),
    resource_id: row.resource_id == null ? null : String(row.resource_id),
    amount_paid: Number(row.amount_paid ?? 0),
    payment_status: (row.payment_status as PaymentStatus) ?? "pending",
    payment_reference: row.payment_reference == null ? null : String(row.payment_reference),
    purchased_at: String(row.purchased_at ?? new Date().toISOString()),
  };
}

export function isMissingSchemaObject(error: { message?: string; code?: string } | null) {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "42703" || error.code === "PGRST204" || error.code === "PGRST205") {
    return true;
  }
  const message = error.message ?? "";
  return /relation .* does not exist|column .* does not exist|could not find the table|schema cache/i.test(message);
}

export function isDbUnavailable(error: { message?: string } | null) {
  const message = error?.message ?? "";
  return /exceed_egress_quota|restricted due to the following violations|service is restricted|spend cap/i.test(message);
}

export function raiseDb(error: { message?: string } | null) {
  if (!error) return;
  const message = error.message ?? "Database request failed.";
  if (/relation|does not exist|schema cache|column/i.test(message)) {
    throw new Error("Supabase is missing the Meridian tables. Run supabase/migrations/001_init.sql in the SQL editor.");
  }
  throw new Error(message);
}
