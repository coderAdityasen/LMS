"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Bell,
  BellRing,
  CalendarClock,
  ExternalLink,
  PlayCircle,
  UserCheck,
  Video,
} from "lucide-react";
import { toggleClassReminderAction } from "@/lib/actions/live-classes";
import type { LiveClass } from "@/lib/types";
import { buttonClass } from "@/lib/ui";
import { formatDateTime } from "@/lib/utils";

type Tab = "upcoming" | "reminders" | "past";

export function LiveClassesView({
  classes,
  supported,
  isAdmin,
}: {
  classes: LiveClass[];
  supported: boolean;
  isAdmin: boolean;
}) {
  const [tab, setTab] = useState<Tab>("upcoming");
  const [, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);

  const [optimisticClasses, setOptimisticReminder] = useOptimistic(
    classes,
    (state, update: { id: string; enabled: boolean }) =>
      state.map((item) => (item.id === update.id ? { ...item, has_reminder: update.enabled } : item)),
  );

  const nowMs = Date.now();
  const upcoming = useMemo(
    () =>
      optimisticClasses.filter((cls) => {
        if (cls.status === "cancelled" || cls.status === "completed") return false;
        const endMs = new Date(cls.starts_at).getTime() + cls.duration_minutes * 60_000;
        return cls.status === "live" || endMs >= nowMs;
      }),
    [optimisticClasses, nowMs],
  );

  const past = useMemo(
    () =>
      optimisticClasses
        .filter((cls) => {
          if (cls.status === "completed") return true;
          const endMs = new Date(cls.starts_at).getTime() + cls.duration_minutes * 60_000;
          return cls.status !== "cancelled" && cls.status !== "live" && endMs < nowMs;
        })
        .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()),
    [optimisticClasses, nowMs],
  );

  const reminded = useMemo(
    () => upcoming.filter((cls) => cls.has_reminder),
    [upcoming],
  );

  const visible = tab === "upcoming" ? upcoming : tab === "reminders" ? reminded : past;

  function handleToggleReminder(cls: LiveClass) {
    const nextEnabled = !cls.has_reminder;
    setBusyId(cls.id);
    startTransition(async () => {
      setOptimisticReminder({ id: cls.id, enabled: nextEnabled });
      const formData = new FormData();
      formData.append("live_class_id", cls.id);
      const res = await toggleClassReminderAction(formData);
      setBusyId(null);
      if (!res.ok) {
        toast.error(res.error ?? "Could not update reminder.");
        return;
      }
      toast.success(res.enabled ? "Class reminder activated." : "Class reminder removed.");
    });
  }

  return (
    <div className="space-y-6">
      {!supported && isAdmin ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Database migration pending:</strong> Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
            supabase/migrations/003_live_classes_notifications.sql
          </code>{" "}
          in Supabase SQL Editor to enable live Zoom classes and reminders.
        </div>
      ) : null}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs">
        <button
          type="button"
          onClick={() => setTab("upcoming")}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === "upcoming"
              ? "bg-brand text-white shadow-xs"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Upcoming ({upcoming.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("reminders")}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === "reminders"
              ? "bg-brand text-white shadow-xs"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Reminders Set ({reminded.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("past")}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === "past"
              ? "bg-brand text-white shadow-xs"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Past &amp; Recordings ({past.length})
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-xs">
          <Video className="mx-auto h-9 w-9 text-slate-300" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            {tab === "upcoming"
              ? "No upcoming live classes right now"
              : tab === "reminders"
              ? "No active reminders"
              : "No past live classes yet"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            {tab === "reminders"
              ? "Click Remind me on any upcoming Zoom session to get notified before it starts."
              : "When instructors schedule live Zoom classes for your enrolled courses, timings and join links appear here."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {visible.map((cls) => {
            const isLive = cls.status === "live";
            const isPast = tab === "past";

            return (
              <article
                key={cls.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition hover:border-purple-200"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {isLive ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-500" />
                          Live Now
                        </span>
                      ) : isPast ? (
                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          Completed
                        </span>
                      ) : (
                        <span className="rounded-full border border-purple-200 bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold text-brand">
                          Scheduled
                        </span>
                      )}
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                        {cls.course_title}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{cls.title}</h2>
                    {cls.description ? (
                      <p className="max-w-2xl text-sm leading-6 text-slate-500">{cls.description}</p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                        <CalendarClock className="h-4 w-4 text-brand" />
                        {formatDateTime(cls.starts_at)} · {cls.duration_minutes} mins
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <UserCheck className="h-4 w-4 text-slate-400" />
                        <span>
                          <strong className="text-slate-800">{cls.teacher_name}</strong>
                          {cls.teacher_title ? ` (${cls.teacher_title})` : ""}
                        </span>
                      </span>
                    </div>

                    {cls.zoom_meeting_number || cls.zoom_passcode ? (
                      <div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
                        {cls.zoom_meeting_number ? (
                          <span>
                            Zoom Session #{" "}
                            <code className="font-mono font-bold text-slate-900">
                              {cls.zoom_meeting_number}
                            </code>
                          </span>
                        ) : null}
                        {cls.zoom_passcode ? (
                          <span>
                            Passcode{" "}
                            <code className="font-mono font-bold text-slate-900">
                              {cls.zoom_passcode}
                            </code>
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    {!isPast ? (
                      <button
                        type="button"
                        disabled={busyId === cls.id}
                        onClick={() => handleToggleReminder(cls)}
                        className={buttonClass(cls.has_reminder ? "secondary" : "outline", "sm")}
                      >
                        {cls.has_reminder ? (
                          <>
                            <BellRing className="h-4 w-4 text-amber-300" />
                            <span>Reminder set</span>
                          </>
                        ) : (
                          <>
                            <Bell className="h-4 w-4" />
                            <span>Remind me</span>
                          </>
                        )}
                      </button>
                    ) : null}

                    {!isPast && cls.zoom_join_url ? (
                      <a
                        href={cls.zoom_join_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClass("primary", "sm")}
                      >
                        <ExternalLink className="h-4 w-4" />
                        <span>Join Zoom Class</span>
                      </a>
                    ) : null}

                    {isPast && cls.recording_url ? (
                      <a
                        href={cls.recording_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClass("primary", "sm")}
                      >
                        <PlayCircle className="h-4 w-4" />
                        <span>Watch Recording</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
