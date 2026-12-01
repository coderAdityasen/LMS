"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { BellRing, CalendarClock, ExternalLink, Trash2, UserCheck, Video } from "lucide-react";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  deleteLiveClassAction,
  sendLiveClassReminderAction,
  updateLiveClassStatusAction,
} from "@/lib/actions/live-classes";
import type { LiveClass, LiveClassStatus } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

export function LiveClassList({ classes }: { classes: LiveClass[] }) {
  const [isPending, startTransition] = useTransition();
  const [statusMap, setStatusMap] = useState<Record<string, LiveClassStatus>>({});
  const [recordingMap, setRecordingMap] = useState<Record<string, string>>({});

  if (classes.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
        <Video className="mx-auto h-9 w-9 text-slate-300" />
        <h3 className="mt-3 text-base font-bold text-slate-900">No live classes scheduled yet</h3>
        <p className="mt-1 text-xs text-slate-500">
          Use the form above to schedule a Zoom class for any course or all students.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Scheduled &amp; Past Sessions</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {classes.length} {classes.length === 1 ? "Session" : "Sessions"}
        </span>
      </div>

      <div className="space-y-4">
        {classes.map((cls) => {
          const currentStatus = statusMap[cls.id] ?? cls.status;
          const currentRecording = recordingMap[cls.id] ?? cls.recording_url ?? "";

          return (
            <article
              key={cls.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                      {cls.course_title}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                      {cls.status}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                      {cls.reminder_count ?? 0} reminder(s) set
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{cls.title}</h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                      {formatDateTime(cls.starts_at)} ({cls.duration_minutes} min)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                      {cls.teacher_name}
                    </span>
                    {cls.zoom_meeting_number ? (
                      <span>Zoom ID: {cls.zoom_meeting_number}</span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {cls.zoom_join_url ? (
                    <a
                      href={cls.zoom_join_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Zoom Link
                    </a>
                  ) : null}

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        const fd = new FormData();
                        fd.append("id", cls.id);
                        await sendLiveClassReminderAction(fd);
                        toast.success("Reminder notification sent to learners.");
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    Send Reminder
                  </button>

                  <ConfirmForm action={deleteLiveClassAction} message={`Delete "${cls.title}"?`}>
                    <input type="hidden" name="id" value={cls.id} />
                    <button
                      type="submit"
                      title="Delete session"
                      className="grid h-8 w-8 place-items-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </ConfirmForm>
                </div>
              </div>

              <form
                action={async (fd) => {
                  await updateLiveClassStatusAction(fd);
                  toast.success("Session updated.");
                }}
                className="flex flex-col gap-2.5 border-t border-slate-100 pt-3 sm:flex-row sm:items-center"
              >
                <input type="hidden" name="id" value={cls.id} />
                <select
                  name="status"
                  value={currentStatus}
                  onChange={(e) =>
                    setStatusMap((prev) => ({
                      ...prev,
                      [cls.id]: e.target.value as LiveClassStatus,
                    }))
                  }
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="live">Live Now</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <input
                  name="recording_url"
                  type="url"
                  value={currentRecording}
                  onChange={(e) =>
                    setRecordingMap((prev) => ({ ...prev, [cls.id]: e.target.value }))
                  }
                  placeholder="Optional recording URL (https://...)"
                  className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
                />
                <SubmitButton size="sm" variant="outline" pendingLabel="Saving...">
                  Update Status
                </SubmitButton>
              </form>
            </article>
          );
        })}
      </div>
    </div>
  );
}
