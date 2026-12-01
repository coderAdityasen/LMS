import {
  isDbUnavailable,
  isMissingSchemaObject,
  mapAnnouncement,
  mapNotification,
  raiseDb,
} from "@/lib/data/mappers";
import { assertScheduleSchema } from "@/lib/data/schedule-schema";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  AnnouncementCategory,
  AnnouncementItem,
  NotificationItem,
  NotificationType,
} from "@/lib/types";

/** Resolves all learner user IDs eligible for a course-scoped or global broadcast. */
export async function resolveAudienceUserIds(courseId: string | null): Promise<string[]> {
  const admin = createAdminClient();
  const client = admin ?? (await createClient());

  if (!courseId) {
    const { data, error } = await client.from("profiles").select("id");
    if (error && !isDbUnavailable(error)) raiseDb(error);
    return (data ?? []).map((row) => String(row.id));
  }

  const [enrollmentsRes, purchasesRes] = await Promise.all([
    client.from("enrollments").select("user_id").eq("course_id", courseId),
    client
      .from("purchases")
      .select("user_id")
      .eq("course_id", courseId)
      .eq("payment_status", "completed"),
  ]);

  const ids = new Set<string>();
  if (!enrollmentsRes.error) {
    for (const row of enrollmentsRes.data ?? []) ids.add(String(row.user_id));
  } else if (!isMissingSchemaObject(enrollmentsRes.error) && !isDbUnavailable(enrollmentsRes.error)) {
    raiseDb(enrollmentsRes.error);
  }

  if (!purchasesRes.error) {
    for (const row of purchasesRes.data ?? []) ids.add(String(row.user_id));
  } else if (!isDbUnavailable(purchasesRes.error)) {
    raiseDb(purchasesRes.error);
  }

  return Array.from(ids);
}

/** Inserts notification records for a list of users using the service-role client. */
export async function dispatchNotifications(input: {
  userIds: string[];
  type: NotificationType;
  title: string;
  message: string;
  href?: string | null;
}): Promise<number> {
  if (input.userIds.length === 0) return 0;
  const admin = createAdminClient();
  if (!admin) return 0;

  const uniqueIds = Array.from(new Set(input.userIds));
  const rows = uniqueIds.map((userId) => ({
    user_id: userId,
    type: input.type,
    title: input.title,
    message: input.message,
    href: input.href ?? null,
    is_read: false,
  }));

  const { error } = await admin.from("notifications").insert(rows);
  if (isMissingSchemaObject(error)) return 0;
  raiseDb(error);
  return rows.length;
}

/** Lists notifications for a single learner along with unread count. */
export async function listStudentNotifications(
  userId: string,
  limit = 40,
): Promise<{ items: NotificationItem[]; unreadCount: number; supported: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { items: [], unreadCount: 0, supported: false };
  }
  raiseDb(error);

  const items = (data ?? []).map((row) => mapNotification(row as Record<string, unknown>));
  const unreadCount = items.filter((item) => !item.is_read).length;
  return { items, unreadCount, supported: true };
}

/** Returns unread notification count for sidebar badges. */
export async function getUnreadNotificationCount(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false);

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) return 0;
  if (error) return 0;
  return count ?? 0;
}

/** Marks a single learner notification as read. */
export async function markNotificationRead(userId: string, notificationId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", userId);

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) return;
  raiseDb(error);
}

/** Marks all unread notifications for a learner as read. */
export async function markAllNotificationsRead(userId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", userId)
    .eq("is_read", false);

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) return;
  raiseDb(error);
}

/** Lists announcements visible to the signed-in learner (global + enrolled courses). */
export async function listStudentAnnouncements(
  limit = 30,
): Promise<{ items: AnnouncementItem[]; supported: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("announcements")
    .select("*, courses(title)")
    .order("published_at", { ascending: false })
    .limit(limit);

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { items: [], supported: false };
  }
  raiseDb(error);

  return {
    items: (data ?? []).map((row) => mapAnnouncement(row as Record<string, unknown>)),
    supported: true,
  };
}

/** Lists all announcements for the admin console. */
export async function listAllAnnouncements(): Promise<{
  items: AnnouncementItem[];
  supported: boolean;
}> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { data, error } = await supabase
    .from("announcements")
    .select("*, courses(title)")
    .order("published_at", { ascending: false })
    .limit(60);

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { items: [], supported: false };
  }
  raiseDb(error);

  return {
    items: (data ?? []).map((row) => mapAnnouncement(row as Record<string, unknown>)),
    supported: true,
  };
}

/** Creates an announcement and dispatches notifications to eligible learners. */
export async function createAnnouncement(input: {
  courseId: string | null;
  title: string;
  body: string;
  category: AnnouncementCategory;
  dueAt: string | null;
  href: string | null;
  createdBy: string;
}): Promise<{ id: string; notifiedCount: number }> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const id = crypto.randomUUID();

  const { error } = await supabase.from("announcements").insert({
    id,
    course_id: input.courseId,
    title: input.title,
    body: input.body,
    category: input.category,
    due_at: input.dueAt,
    href: input.href,
    created_by: input.createdBy,
  });
  assertScheduleSchema(error);
  raiseDb(error);

  const userIds = await resolveAudienceUserIds(input.courseId);
  const targetHref =
    input.href ||
    (input.courseId ? `/dashboard/courses/${input.courseId}` : "/dashboard/schedule");

  const notifiedCount = await dispatchNotifications({
    userIds,
    type: input.category,
    title: input.title,
    message: input.body,
    href: targetHref,
  });

  return { id, notifiedCount };
}

/** Deletes an announcement by ID. */
export async function deleteAnnouncement(id: string): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (isMissingSchemaObject(error)) return;
  raiseDb(error);
}
