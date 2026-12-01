import { listStudentAssessments } from "@/lib/data/assessments-repo";
import {
  hasEnrollmentOrPurchase,
  listUserEnrolledCourseIds,
} from "@/lib/data/enrollment-access";
import { listStudentLiveClasses } from "@/lib/data/live-classes-repo";
import {
  isDbUnavailable,
  isMissingSchemaObject,
  mapCourse,
  mapLessonProgress,
  raiseDb,
} from "@/lib/data/mappers";
import {
  listStudentAnnouncements,
  listStudentNotifications,
} from "@/lib/data/notifications-repo";
import { listStudentResources } from "@/lib/data/resources-repo";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  DashboardOverview,
  ImportantUpdateItem,
  LearningItem,
  LessonProgressRecord,
  PaymentStatus,
  RecentActivityItem,
  UpcomingLiveClassPreview,
} from "@/lib/types";

type RawCoursePdfSummary = {
  id: string;
  title?: string;
  sort_order: number;
  created_at?: string;
};

type RawEnrolledRow = {
  granted_at?: string;
  purchased_at?: string;
  course_id: string;
  courses: (Record<string, unknown> & { course_pdfs?: RawCoursePdfSummary[] }) | null;
};

export { hasEnrollmentOrPurchase, listUserEnrolledCourseIds };

/** Keeps the enrollments table aligned whenever a purchase is created or its status changes. */
export async function syncEnrollmentForPurchase(input: {
  userId: string;
  courseId: string;
  purchaseId: string;
  status: PaymentStatus;
}): Promise<void> {
  const admin = createAdminClient();
  if (!admin) return;

  if (input.status === "completed") {
    const { error } = await admin.from("enrollments").upsert(
      {
        user_id: input.userId,
        course_id: input.courseId,
        purchase_id: input.purchaseId,
      },
      { onConflict: "user_id,course_id" },
    );
    if (error && !isMissingSchemaObject(error)) raiseDb(error);
    return;
  }

  const { error } = await admin
    .from("enrollments")
    .delete()
    .eq("user_id", input.userId)
    .eq("course_id", input.courseId);
  if (error && !isMissingSchemaObject(error)) raiseDb(error);
}

/** Loads a learner's server-backed lesson progress records, degrading cleanly pre-migration. */
export async function getUserLessonProgress(
  userId: string,
  courseId?: string,
): Promise<{ records: LessonProgressRecord[]; supported: boolean }> {
  const supabase = await createClient();
  let query = supabase
    .from("lesson_progress")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (courseId) {
    query = query.eq("course_id", courseId);
  }

  const { data, error } = await query;
  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { records: [], supported: false };
  }
  raiseDb(error);

  return {
    records: (data ?? []).map((row) => mapLessonProgress(row as Record<string, unknown>)),
    supported: true,
  };
}

/** Records lesson access ("touch") or explicit completion status in lesson_progress. */
export async function upsertLessonProgress(input: {
  userId: string;
  courseId: string;
  lessonId: string;
  mode: "touch" | "set";
  completed?: boolean;
  lastPositionSeconds?: number;
}): Promise<{ persisted: boolean }> {
  const supabase = await createClient();
  const now = new Date().toISOString();

  const existingRes = await supabase
    .from("lesson_progress")
    .select("*")
    .eq("user_id", input.userId)
    .eq("lesson_id", input.lessonId)
    .maybeSingle();

  if (isMissingSchemaObject(existingRes.error) || isDbUnavailable(existingRes.error)) {
    return { persisted: false };
  }
  raiseDb(existingRes.error);

  const existing = existingRes.data
    ? mapLessonProgress(existingRes.data as Record<string, unknown>)
    : null;

  let nextStatus: "in_progress" | "completed";
  let nextCompletedAt: string | null;

  if (input.mode === "set") {
    nextStatus = input.completed ? "completed" : "in_progress";
    nextCompletedAt = input.completed ? existing?.completed_at ?? now : null;
  } else {
    nextStatus = existing?.status === "completed" ? "completed" : "in_progress";
    nextCompletedAt = existing?.status === "completed" ? existing.completed_at : null;
  }

  const { error } = await supabase.from("lesson_progress").upsert(
    {
      user_id: input.userId,
      course_id: input.courseId,
      lesson_id: input.lessonId,
      status: nextStatus,
      last_position_seconds:
        input.lastPositionSeconds !== undefined
          ? input.lastPositionSeconds
          : existing?.last_position_seconds ?? 0,
      completed_at: nextCompletedAt,
      updated_at: now,
    },
    { onConflict: "user_id,lesson_id" },
  );

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { persisted: false };
  }
  raiseDb(error);
  return { persisted: true };
}

async function fetchEnrolledCourseRows(userId: string): Promise<RawEnrolledRow[]> {
  const supabase = await createClient();

  const [enrollmentRes, purchaseRes] = await Promise.all([
    supabase
      .from("enrollments")
      .select("granted_at, course_id, courses(*, course_pdfs(id, title, sort_order, created_at))")
      .eq("user_id", userId)
      .order("granted_at", { ascending: false }),
    supabase
      .from("purchases")
      .select("purchased_at, course_id, courses(*, course_pdfs(id, title, sort_order, created_at))")
      .eq("user_id", userId)
      .eq("payment_status", "completed")
      .not("course_id", "is", null)
      .order("purchased_at", { ascending: false }),
  ]);

  if (purchaseRes.error && !isDbUnavailable(purchaseRes.error)) {
    raiseDb(purchaseRes.error);
  }
  if (
    enrollmentRes.error &&
    !isMissingSchemaObject(enrollmentRes.error) &&
    !isDbUnavailable(enrollmentRes.error)
  ) {
    raiseDb(enrollmentRes.error);
  }

  const byCourseId = new Map<string, RawEnrolledRow>();
  const enrollmentRows = (enrollmentRes.error ? [] : enrollmentRes.data ?? []) as unknown as RawEnrolledRow[];
  const purchaseRows = (purchaseRes.error ? [] : purchaseRes.data ?? []) as unknown as RawEnrolledRow[];

  // Enrollments take precedence; completed purchases backfill any rows created prior to migration
  for (const row of enrollmentRows) {
    if (row.courses) byCourseId.set(row.course_id, row);
  }
  for (const row of purchaseRows) {
    if (row.courses && !byCourseId.has(row.course_id)) {
      byCourseId.set(row.course_id, row);
    }
  }

  return Array.from(byCourseId.values());
}

/** Builds server-computed learning summary, courses, recent activity, and overview updates. */
export async function getStudentDashboardOverview(userId: string): Promise<DashboardOverview> {
  const supabase = await createClient();
  const [
    rows,
    progress,
    liveClassesRes,
    announcementsRes,
    notificationsRes,
    resourcesRes,
    assessmentsRes,
    certsCheck,
    bundlesCheck,
  ] = await Promise.all([
    fetchEnrolledCourseRows(userId),
    getUserLessonProgress(userId),
    listStudentLiveClasses(userId),
    listStudentAnnouncements(10),
    listStudentNotifications(userId, 10),
    listStudentResources(userId),
    listStudentAssessments(userId),
    supabase.from("certificates").select("id").eq("user_id", userId).limit(1),
    supabase.from("bundles").select("id").eq("is_published", true).limit(1),
  ]);

  const lessonMetaById = new Map<
    string,
    { title: string; courseId: string; courseTitle: string }
  >();
  const updates: ImportantUpdateItem[] = [];
  const courses: LearningItem[] = [];

  for (const row of rows) {
    if (!row.courses) continue;
    const course = mapCourse(row.courses);
    const pdfs = [...(row.courses.course_pdfs ?? [])].sort((a, b) => a.sort_order - b.sort_order);
    const lessonIds = pdfs.map((p) => p.id);
    const lessonIdSet = new Set(lessonIds);

    for (const pdf of pdfs) {
      lessonMetaById.set(pdf.id, {
        title: pdf.title || "Lesson reading",
        courseId: course.id,
        courseTitle: course.title,
      });
    }

    const courseRecords = progress.records.filter(
      (record) => record.course_id === course.id && lessonIdSet.has(record.lesson_id),
    );
    const completedSet = new Set(
      courseRecords.filter((record) => record.status === "completed").map((record) => record.lesson_id),
    );
    const completedCount = completedSet.size;
    const totalLessons = lessonIds.length;
    const progressPercent = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;
    const firstLessonId = lessonIds[0] ?? null;
    const latestRecord = courseRecords[0];
    const firstIncomplete = lessonIds.find((id) => !completedSet.has(id)) ?? null;
    const resumeLessonId = latestRecord?.lesson_id ?? firstIncomplete ?? firstLessonId;
    const enrolledAt = row.granted_at ?? row.purchased_at ?? course.created_at;

    courses.push({
      id: course.id,
      title: course.title,
      thumbnail_url: course.thumbnail_url,
      partner: course.metadata.partner,
      category: course.metadata.category,
      lessonIds,
      firstLessonId,
      resumeLessonId,
      completedCount,
      totalLessons,
      progressPercent,
      lastActivityAt: latestRecord?.updated_at ?? null,
      purchased_at: enrolledAt,
    });

    updates.push({
      id: `enroll-${course.id}`,
      kind: "enrollment",
      title: `Enrolled in ${course.title}`,
      description:
        totalLessons > 0
          ? `${totalLessons} ${totalLessons === 1 ? "lesson" : "lessons"} ready in your syllabus.`
          : "Course curriculum is ready in your library.",
      createdAt: enrolledAt,
      href: `/dashboard/courses/${course.id}`,
    });

    const newestLesson = [...pdfs].sort((a, b) =>
      String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")),
    )[0];
    if (newestLesson?.created_at) {
      updates.push({
        id: `lesson-${newestLesson.id}`,
        kind: "new_content",
        title: `Reading available: ${newestLesson.title || "New lesson"}`,
        description: `Inside ${course.title}`,
        createdAt: newestLesson.created_at,
        href: `/dashboard/courses/${course.id}/${newestLesson.id}`,
      });
    }
  }

  const recentActivity: RecentActivityItem[] = [];
  for (const record of progress.records) {
    const meta = lessonMetaById.get(record.lesson_id);
    if (!meta) continue;
    recentActivity.push({
      lessonId: record.lesson_id,
      lessonTitle: meta.title,
      courseId: meta.courseId,
      courseTitle: meta.courseTitle,
      status: record.status,
      updatedAt: record.updated_at,
    });
    if (recentActivity.length >= 6) break;
  }

  const completedLessons = courses.reduce((sum, item) => sum + item.completedCount, 0);
  const totalLessons = courses.reduce((sum, item) => sum + item.totalLessons, 0);
  const overallProgress = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const activeCourses = courses
    .filter((c) => c.lastActivityAt && c.progressPercent < 100 && c.resumeLessonId)
    .sort((a, b) => String(b.lastActivityAt).localeCompare(String(a.lastActivityAt)));
  const resumeCourse =
    activeCourses[0] ??
    courses.find((c) => c.progressPercent > 0 && c.progressPercent < 100 && c.resumeLessonId) ??
    courses.find((c) => c.resumeLessonId) ??
    courses[0] ??
    null;

  const nowMs = Date.now();
  const nextLive = liveClassesRes.items.find((cls) => {
    if (cls.status === "cancelled" || cls.status === "completed") return false;
    const endMs = new Date(cls.starts_at).getTime() + cls.duration_minutes * 60_000;
    return cls.status === "live" || endMs >= nowMs;
  });

  const upcomingLiveClass: UpcomingLiveClassPreview | null = nextLive
    ? {
        id: nextLive.id,
        title: nextLive.title,
        courseTitle: nextLive.course_title,
        teacherName: nextLive.teacher_name,
        teacherTitle: nextLive.teacher_title,
        startsAt: nextLive.starts_at,
        durationMinutes: nextLive.duration_minutes,
        zoomMeetingNumber: nextLive.zoom_meeting_number,
        zoomJoinUrl: nextLive.zoom_join_url,
        zoomPasscode: nextLive.zoom_passcode,
        status: nextLive.status,
        hasReminder: Boolean(nextLive.has_reminder),
      }
    : null;

  for (const item of announcementsRes.items) {
    updates.push({
      id: `ann-${item.id}`,
      kind: item.category,
      title: item.title,
      description: item.body,
      createdAt: item.due_at ?? item.published_at,
      href: item.href || "/dashboard/schedule",
    });
  }

  for (const note of notificationsRes.items.slice(0, 4)) {
    if (note.type === "live_class" || note.type === "reminder") {
      updates.push({
        id: `note-${note.id}`,
        kind: note.type,
        title: note.title,
        description: note.message,
        createdAt: note.created_at,
        href: note.href || "/dashboard/live-classes",
      });
    }
  }

  for (const resItem of resourcesRes.items.slice(0, 3)) {
    updates.push({
      id: `resource-${resItem.id}`,
      kind: "new_content",
      title: `Resource: ${resItem.title}`,
      description: `${resItem.subject} · ${resItem.resource_type.replace("_", " ")}`,
      createdAt: resItem.created_at,
      href: "/dashboard/resources",
    });
  }

  for (const assessment of assessmentsRes.items.slice(0, 4)) {
    const label = assessment.type === "quiz" ? "Quiz" : "Assignment";
    const statusText = assessment.has_passed
      ? `Passed (${assessment.best_score ?? assessment.passing_score}/${assessment.max_score})`
      : assessment.latest_submission?.status === "submitted"
      ? "Submitted · awaiting grade"
      : assessment.due_at
      ? `Passing score ${assessment.passing_score}/${assessment.max_score}`
      : `${label} · ${assessment.course_title}`;

    updates.push({
      id: `assessment-${assessment.id}`,
      kind: assessment.due_at && !assessment.has_passed ? "deadline" : "new_content",
      title: `${label}: ${assessment.title}`,
      description: statusText,
      createdAt: assessment.due_at ?? assessment.created_at,
      href: `/dashboard/assessments/${assessment.id}`,
    });
  }

  updates.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  return {
    summary: {
      enrolledCourses: courses.length,
      completedLessons,
      totalLessons,
      overallProgress,
      recentActivityCount: recentActivity.length,
    },
    courses,
    resumeCourse,
    recentActivity,
    upcomingLiveClass,
    importantUpdates: updates.slice(0, 6),
    unreadNotifications: notificationsRes.unreadCount,
    progressSynced: progress.supported,
    phase2Synced: liveClassesRes.supported && announcementsRes.supported && notificationsRes.supported,
    resourcesSynced: resourcesRes.supported,
    assessmentsSynced: assessmentsRes.supported,
    phase5Synced:
      !isMissingSchemaObject(certsCheck.error) && !isMissingSchemaObject(bundlesCheck.error),
  };
}
