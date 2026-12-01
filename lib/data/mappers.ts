import type {
  AnnouncementCategory,
  AnnouncementItem,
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
  ResourceItem,
  ResourceType,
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

function readCourseTitle(coursesField: unknown): string {
  if (!coursesField) return "All Courses";
  if (Array.isArray(coursesField)) {
    const first = coursesField[0] as { title?: unknown } | undefined;
    return first?.title ? String(first.title) : "All Courses";
  }
  const obj = coursesField as { title?: unknown };
  return obj.title ? String(obj.title) : "All Courses";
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

export function mapPurchase(row: Record<string, unknown>): Purchase {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    course_id: String(row.course_id),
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
