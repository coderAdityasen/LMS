"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth/current-user";
import {
  createLiveClass,
  deleteLiveClass,
  sendLiveClassReminderNotifications,
  toggleClassReminder,
  updateLiveClassStatus,
} from "@/lib/data/repository";
import type { ActionState, LiveClassStatus } from "@/lib/types";
import { liveClassSchema } from "@/lib/validators";

function refreshLiveClassPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/live-classes");
  revalidatePath("/dashboard/schedule");
  revalidatePath("/admin/live-classes");
}

export async function createLiveClassAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = liveClassSchema.safeParse({
    course_id: formData.get("course_id") || "",
    title: formData.get("title"),
    description: formData.get("description") || "",
    teacher_name: formData.get("teacher_name"),
    teacher_title: formData.get("teacher_title") || "",
    starts_at: formData.get("starts_at"),
    duration_minutes: formData.get("duration_minutes") || 60,
    zoom_meeting_number: formData.get("zoom_meeting_number") || "",
    zoom_join_url: formData.get("zoom_join_url") || "",
    zoom_passcode: formData.get("zoom_passcode") || "",
    recording_url: formData.get("recording_url") || "",
    status: formData.get("status") || "scheduled",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the live class form and try again." };
  }

  try {
    const res = await createLiveClass({
      courseId: parsed.data.course_id || null,
      title: parsed.data.title,
      description: parsed.data.description || null,
      teacherName: parsed.data.teacher_name,
      teacherTitle: parsed.data.teacher_title || null,
      startsAt: new Date(parsed.data.starts_at).toISOString(),
      durationMinutes: parsed.data.duration_minutes,
      zoomMeetingNumber: parsed.data.zoom_meeting_number || null,
      zoomJoinUrl: parsed.data.zoom_join_url || null,
      zoomPasscode: parsed.data.zoom_passcode || null,
      recordingUrl: parsed.data.recording_url || null,
      status: parsed.data.status,
      notifyStudents: formData.get("notify_students") === "on",
      createdBy: admin.id,
    });
    refreshLiveClassPaths();
    return {
      ok: true,
      message:
        res.notifiedCount > 0
          ? `Live class scheduled and ${res.notifiedCount} learner(s) notified.`
          : "Live class scheduled.",
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not schedule live class." };
  }
}

export async function updateLiveClassStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const rawStatus = String(formData.get("status") ?? "scheduled");
  const status: LiveClassStatus =
    rawStatus === "live" || rawStatus === "completed" || rawStatus === "cancelled"
      ? rawStatus
      : "scheduled";
  const recordingRaw = String(formData.get("recording_url") ?? "").trim();
  const recordingUrl =
    recordingRaw && /^https?:\/\//i.test(recordingRaw) ? recordingRaw : undefined;

  if (!id) return;
  await updateLiveClassStatus({ id, status, recordingUrl });
  refreshLiveClassPaths();
}

export async function sendLiveClassReminderAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await sendLiveClassReminderNotifications(id);
  refreshLiveClassPaths();
}

export async function deleteLiveClassAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await deleteLiveClass(id);
  refreshLiveClassPaths();
}

export async function toggleClassReminderAction(
  formData: FormData,
): Promise<{ ok: boolean; enabled?: boolean; error?: string }> {
  const user = await requireUser();
  const liveClassId = String(formData.get("live_class_id") ?? "");
  if (!liveClassId) return { ok: false, error: "Live class ID missing." };

  try {
    const res = await toggleClassReminder({ userId: user.id, liveClassId });
    refreshLiveClassPaths();
    return { ok: true, enabled: res.enabled };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not update reminder." };
  }
}
