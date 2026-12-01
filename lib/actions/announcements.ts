"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth/current-user";
import {
  createAnnouncement,
  deleteAnnouncement,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/data/repository";
import type { ActionState } from "@/lib/types";
import { announcementSchema } from "@/lib/validators";

function refreshAlertPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/schedule");
  revalidatePath("/admin/announcements");
}

export async function createAnnouncementAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = announcementSchema.safeParse({
    course_id: formData.get("course_id") || "",
    title: formData.get("title"),
    body: formData.get("body"),
    category: formData.get("category") || "announcement",
    due_at: formData.get("due_at") || "",
    href: formData.get("href") || "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the announcement details and try again." };
  }

  try {
    const res = await createAnnouncement({
      courseId: parsed.data.course_id || null,
      title: parsed.data.title,
      body: parsed.data.body,
      category: parsed.data.category,
      dueAt: parsed.data.due_at ? new Date(parsed.data.due_at).toISOString() : null,
      href: parsed.data.href || null,
      createdBy: admin.id,
    });
    refreshAlertPaths();
    return {
      ok: true,
      message:
        res.notifiedCount > 0
          ? `Published and notified ${res.notifiedCount} learner(s).`
          : "Announcement published.",
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not publish announcement." };
  }
}

export async function deleteAnnouncementAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await deleteAnnouncement(id);
  refreshAlertPaths();
}

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await markNotificationRead(user.id, id);
  refreshAlertPaths();
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const user = await requireUser();
  await markAllNotificationsRead(user.id);
  refreshAlertPaths();
}
