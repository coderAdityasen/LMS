import { listStudentAssessmentDeadlines } from "@/lib/data/assessments-repo";
import {
  isDbUnavailable,
  isMissingSchemaObject,
  mapLiveClass,
  raiseDb,
} from "@/lib/data/mappers";
import { assertScheduleSchema } from "@/lib/data/schedule-schema";
import {
  dispatchNotifications,
  listStudentAnnouncements,
  listStudentNotifications,
  resolveAudienceUserIds,
} from "@/lib/data/notifications-repo";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  LiveClass,
  LiveClassStatus,
  ScheduleEvent,
} from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

/** Lists live classes visible to the learner along with their reminder state. */
export async function listStudentLiveClasses(
  userId: string,
): Promise<{ items: LiveClass[]; supported: boolean }> {
  const supabase = await createClient();

  const [classesRes, remindersRes] = await Promise.all([
    supabase
      .from("live_classes")
      .select("*, courses(title)")
      .order("starts_at", { ascending: true }),
    supabase
      .from("class_reminders")
      .select("live_class_id")
      .eq("user_id", userId),
  ]);

  if (isMissingSchemaObject(classesRes.error) || isDbUnavailable(classesRes.error)) {
    return { items: [], supported: false };
  }
  raiseDb(classesRes.error);

  const reminderSet = new Set<string>();
  if (!remindersRes.error) {
    for (const row of remindersRes.data ?? []) {
      reminderSet.add(String(row.live_class_id));
    }
  } else if (!isMissingSchemaObject(remindersRes.error) && !isDbUnavailable(remindersRes.error)) {
    raiseDb(remindersRes.error);
  }

  const items = (classesRes.data ?? []).map((row) => {
    const mapped = mapLiveClass(row as Record<string, unknown>);
    return {
      ...mapped,
      has_reminder: reminderSet.has(mapped.id),
    };
  });

  return { items, supported: true };
}

/** Lists all live classes with reminder counts for the admin console. */
export async function listAllLiveClasses(): Promise<{
  items: LiveClass[];
  supported: boolean;
}> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const [classesRes, remindersRes] = await Promise.all([
    supabase
      .from("live_classes")
      .select("*, courses(title)")
      .order("starts_at", { ascending: false }),
    supabase.from("class_reminders").select("live_class_id"),
  ]);

  if (isMissingSchemaObject(classesRes.error) || isDbUnavailable(classesRes.error)) {
    return { items: [], supported: false };
  }
  raiseDb(classesRes.error);

  const counts = new Map<string, number>();
  if (!remindersRes.error) {
    for (const row of remindersRes.data ?? []) {
      const id = String(row.live_class_id);
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }

  const items = (classesRes.data ?? []).map((row) => {
    const mapped = mapLiveClass(row as Record<string, unknown>);
    return {
      ...mapped,
      reminder_count: counts.get(mapped.id) ?? 0,
    };
  });

  return { items, supported: true };
}

/** Creates a live Zoom class and optionally notifies eligible students. */
export async function createLiveClass(input: {
  courseId: string | null;
  title: string;
  description: string | null;
  teacherName: string;
  teacherTitle: string | null;
  startsAt: string;
  durationMinutes: number;
  zoomMeetingNumber: string | null;
  zoomJoinUrl: string | null;
  zoomPasscode: string | null;
  recordingUrl: string | null;
  status: LiveClassStatus;
  notifyStudents: boolean;
  createdBy: string;
}): Promise<{ id: string; notifiedCount: number }> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const id = crypto.randomUUID();

  const { error } = await supabase.from("live_classes").insert({
    id,
    course_id: input.courseId,
    title: input.title,
    description: input.description,
    teacher_name: input.teacherName,
    teacher_title: input.teacherTitle,
    starts_at: input.startsAt,
    duration_minutes: input.durationMinutes,
    zoom_meeting_number: input.zoomMeetingNumber,
    zoom_join_url: input.zoomJoinUrl,
    zoom_passcode: input.zoomPasscode,
    recording_url: input.recordingUrl,
    status: input.status,
    created_by: input.createdBy,
  });
  assertScheduleSchema(error);
  raiseDb(error);

  let notifiedCount = 0;
  if (input.notifyStudents && input.status !== "cancelled") {
    const userIds = await resolveAudienceUserIds(input.courseId);
    notifiedCount = await dispatchNotifications({
      userIds,
      type: "live_class",
      title: `New live class: ${input.title}`,
      message: `${formatDateTime(input.startsAt)} with ${input.teacherName}`,
      href: "/dashboard/live-classes",
    });
  }

  return { id, notifiedCount };
}

/** Updates status and optional recording link for a live class. */
export async function updateLiveClassStatus(input: {
  id: string;
  status: LiveClassStatus;
  recordingUrl?: string | null;
}): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const patch: Record<string, unknown> = { status: input.status };
  if (input.recordingUrl !== undefined) {
    patch.recording_url = input.recordingUrl || null;
  }

  const { error } = await supabase.from("live_classes").update(patch).eq("id", input.id);
  assertScheduleSchema(error);
  raiseDb(error);
}

/** Deletes a live class session. */
export async function deleteLiveClass(id: string): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { error } = await supabase.from("live_classes").delete().eq("id", id);
  if (isMissingSchemaObject(error)) return;
  raiseDb(error);
}

/** Toggles a learner's reminder preference for a visible live class. */
export async function toggleClassReminder(input: {
  userId: string;
  liveClassId: string;
}): Promise<{ enabled: boolean; supported: boolean }> {
  const supabase = await createClient();

  const existing = await supabase
    .from("class_reminders")
    .select("live_class_id")
    .eq("user_id", input.userId)
    .eq("live_class_id", input.liveClassId)
    .maybeSingle();

  if (isMissingSchemaObject(existing.error) || isDbUnavailable(existing.error)) {
    return { enabled: false, supported: false };
  }
  raiseDb(existing.error);

  if (existing.data) {
    const { error } = await supabase
      .from("class_reminders")
      .delete()
      .eq("user_id", input.userId)
      .eq("live_class_id", input.liveClassId);
    raiseDb(error);
    return { enabled: false, supported: true };
  }

  const liveRes = await supabase
    .from("live_classes")
    .select("id, title, starts_at, teacher_name")
    .eq("id", input.liveClassId)
    .maybeSingle();
  raiseDb(liveRes.error);
  if (!liveRes.data) {
    throw new Error("Live class not found or requires course enrollment.");
  }

  const { error } = await supabase.from("class_reminders").insert({
    user_id: input.userId,
    live_class_id: input.liveClassId,
    remind_minutes_before: 15,
  });
  raiseDb(error);

  await dispatchNotifications({
    userIds: [input.userId],
    type: "reminder",
    title: `Reminder set: ${String(liveRes.data.title)}`,
    message: `Scheduled for ${formatDateTime(String(liveRes.data.starts_at))} with ${String(liveRes.data.teacher_name)}.`,
    href: "/dashboard/live-classes",
  });

  return { enabled: true, supported: true };
}

/** Sends reminder notifications for an upcoming or live class to enrolled or opted-in students. */
export async function sendLiveClassReminderNotifications(liveClassId: string): Promise<number> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const { data: cls, error } = await supabase
    .from("live_classes")
    .select("id, course_id, title, starts_at, teacher_name, status")
    .eq("id", liveClassId)
    .maybeSingle();
  raiseDb(error);
  if (!cls) throw new Error("Live class not found.");

  const { data: reminders } = await supabase
    .from("class_reminders")
    .select("user_id")
    .eq("live_class_id", liveClassId);

  const remindedIds = (reminders ?? []).map((row) => String(row.user_id));
  const audienceIds =
    remindedIds.length > 0
      ? remindedIds
      : await resolveAudienceUserIds(cls.course_id == null ? null : String(cls.course_id));

  const count = await dispatchNotifications({
    userIds: audienceIds,
    type: "reminder",
    title: cls.status === "live" ? `Live now: ${cls.title}` : `Class reminder: ${cls.title}`,
    message: `${formatDateTime(String(cls.starts_at))} · Instructor: ${cls.teacher_name}`,
    href: "/dashboard/live-classes",
  });

  if (admin && remindedIds.length > 0) {
    await admin
      .from("class_reminders")
      .update({ notified_at: new Date().toISOString() })
      .eq("live_class_id", liveClassId);
  }

  return count;
}

/** Aggregates live classes, deadlines, announcements, and notifications for the Schedule page. */
export async function getStudentSchedule(userId: string) {
  const [classesRes, announcementsRes, notificationsRes, assessmentsDeadlinesRes] = await Promise.all([
    listStudentLiveClasses(userId),
    listStudentAnnouncements(40),
    listStudentNotifications(userId, 40),
    listStudentAssessmentDeadlines(userId),
  ]);

  const events: ScheduleEvent[] = [];

  for (const cls of classesRes.items) {
    if (cls.status === "cancelled") continue;
    events.push({
      id: `live-${cls.id}`,
      kind: "live_class",
      title: cls.title,
      subtitle: `${cls.teacher_name}${cls.zoom_meeting_number ? ` · Zoom ID: ${cls.zoom_meeting_number}` : ""}`,
      courseTitle: cls.course_title,
      startsAt: cls.starts_at,
      durationMinutes: cls.duration_minutes,
      href: "/dashboard/live-classes",
      status: cls.status,
    });
  }

  for (const item of announcementsRes.items) {
    events.push({
      id: `ann-${item.id}`,
      kind: item.category === "deadline" ? "deadline" : "announcement",
      title: item.title,
      subtitle: item.body,
      courseTitle: item.course_title,
      startsAt: item.due_at ?? item.published_at,
      durationMinutes: null,
      href: item.href || (item.course_id ? `/dashboard/courses/${item.course_id}` : "/dashboard/schedule"),
    });
  }

  for (const assessment of assessmentsDeadlinesRes.items) {
    if (!assessment.due_at) continue;
    events.push({
      id: `assess-${assessment.id}`,
      kind: "deadline",
      title: `${assessment.type === "quiz" ? "Quiz Due" : "Assignment Due"}: ${assessment.title}`,
      subtitle: `Passing score ${assessment.passing_score}/${assessment.max_score}`,
      courseTitle: assessment.course_title,
      startsAt: assessment.due_at,
      durationMinutes: assessment.time_limit_minutes,
      href: `/dashboard/assessments/${assessment.id}`,
    });
  }

  events.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  return {
    events,
    liveClasses: classesRes.items,
    announcements: announcementsRes.items,
    notifications: notificationsRes.items,
    unreadCount: notificationsRes.unreadCount,
    supported: classesRes.supported && announcementsRes.supported && notificationsRes.supported,
  };
}
