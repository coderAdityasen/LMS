"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Megaphone,
  Video,
} from "lucide-react";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/lib/actions/announcements";
import type { NotificationItem, ScheduleEvent } from "@/lib/types";
import { buttonClass } from "@/lib/ui";
import { formatDate, formatDateTime } from "@/lib/utils";

type EventFilter = "all" | "live_class" | "deadline" | "announcement";

function toDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function ScheduleNotificationsView({
  events,
  notifications,
  unreadCount,
  supported,
  isAdmin,
}: {
  events: ScheduleEvent[];
  notifications: NotificationItem[];
  unreadCount: number;
  supported: boolean;
  isAdmin: boolean;
}) {
  const [filter, setFilter] = useState<EventFilter>("all");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [isPending, startTransition] = useTransition();

  const eventsByDay = useMemo(() => {
    const map = new Map<string, ScheduleEvent[]>();
    for (const ev of events) {
      const key = toDateKey(ev.startsAt);
      if (!key) continue;
      const list = map.get(key) ?? [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const monthCells = useMemo(() => {
    const firstOfMonth = new Date(cursor.year, cursor.month, 1);
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const cells: Array<{ day: number | null; key: string | null }> = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push({ day: null, key: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      cells.push({ day, key });
    }
    return cells;
  }, [cursor]);

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(cursor.year, cursor.month, 1));

  const todayKey = toDateKey(new Date());

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (filter !== "all" && ev.kind !== filter) return false;
      if (selectedDay && toDateKey(ev.startsAt) !== selectedDay) return false;
      return true;
    });
  }, [events, filter, selectedDay]);

  function stepMonth(delta: number) {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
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
          in Supabase SQL Editor to enable schedule alerts, deadlines, and notifications.
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left 2 Cols: Class Calendar + Agenda */}
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {/* Calendar Card */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-brand" />
                <h2 className="text-base font-bold text-slate-900">{monthLabel}</h2>
              </div>
              <div className="flex items-center gap-2">
                {selectedDay ? (
                  <button
                    type="button"
                    onClick={() => setSelectedDay(null)}
                    className="rounded-lg border border-purple-200 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand"
                  >
                    Clear date ({selectedDay})
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => stepMonth(-1)}
                  aria-label="Previous month"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepMonth(1)}
                  aria-label="Next month"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => (
                <div key={label} className="py-1">
                  {label}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1">
              {monthCells.map((cell, idx) => {
                if (!cell.day || !cell.key) {
                  return <div key={`empty-${idx}`} className="h-14 rounded-xl" />;
                }
                const dayEvents = eventsByDay.get(cell.key) ?? [];
                const isToday = cell.key === todayKey;
                const isSelected = cell.key === selectedDay;

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDay(isSelected ? null : cell.key)}
                    className={`flex h-14 flex-col items-center justify-between rounded-xl border p-1.5 text-xs transition ${
                      isSelected
                        ? "border-brand bg-brand-soft text-brand font-bold"
                        : isToday
                        ? "border-indigo-300 bg-indigo-50/50 font-bold text-indigo-900"
                        : "border-transparent hover:border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <span>{cell.day}</span>
                    {dayEvents.length > 0 ? (
                      <div className="flex items-center gap-0.5">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <span
                            key={ev.id}
                            className={`h-1.5 w-1.5 rounded-full ${
                              ev.kind === "live_class"
                                ? "bg-indigo-600"
                                : ev.kind === "deadline"
                                ? "bg-rose-500"
                                : "bg-amber-500"
                            }`}
                          />
                        ))}
                      </div>
                    ) : (
                      <span className="h-1.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Chronological Agenda & Deadlines */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedDay ? `Events on ${selectedDay}` : "Classes, Deadlines & Announcements"}
                </h2>
                <p className="text-xs text-slate-500">Click any date above to filter the agenda</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "live_class", label: "Live Classes" },
                    { id: "deadline", label: "Deadlines" },
                    { id: "announcement", label: "Notices" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      filter === item.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredEvents.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-slate-500">
                No scheduled events match the selected filter.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filteredEvents.map((ev) => (
                  <li key={ev.id}>
                    <Link
                      href={ev.href}
                      className="flex flex-col gap-2 px-6 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              ev.kind === "live_class"
                                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                                : ev.kind === "deadline"
                                ? "border-rose-200 bg-rose-50 text-rose-700"
                                : "border-amber-200 bg-amber-50 text-amber-700"
                            }`}
                          >
                            {ev.kind === "live_class" ? (
                              <Video className="h-3 w-3" />
                            ) : ev.kind === "deadline" ? (
                              <Clock className="h-3 w-3" />
                            ) : (
                              <Megaphone className="h-3 w-3" />
                            )}
                            {ev.kind === "live_class"
                              ? "Live Class"
                              : ev.kind === "deadline"
                              ? "Deadline"
                              : "Announcement"}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">{ev.courseTitle}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-900">{ev.title}</p>
                        <p className="line-clamp-2 text-xs text-slate-500">{ev.subtitle}</p>
                      </div>

                      <div className="shrink-0 text-xs font-semibold text-slate-600 sm:text-right">
                        <p>{formatDateTime(ev.startsAt)}</p>
                        {ev.durationMinutes ? (
                          <p className="mt-0.5 font-normal text-slate-400">
                            {ev.durationMinutes} mins
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right Col: Notifications & Alerts Inbox */}
        <section className="min-w-0 h-fit overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-brand" />
              <h2 className="text-base font-bold text-slate-900">Notifications</h2>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                  {unreadCount}
                </span>
              ) : null}
            </div>

            {unreadCount > 0 ? (
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await markAllNotificationsReadAction();
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:text-brand-dark disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark all read</span>
              </button>
            ) : null}
          </div>

          {notifications.length === 0 ? (
            <div className="px-5 py-12 text-center text-xs text-slate-500">
              No notifications yet. New live classes, reminders, deadlines, and announcements will appear here.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {notifications.map((note) => (
                <li
                  key={note.id}
                  className={`p-4 transition ${note.is_read ? "bg-white" : "bg-brand-soft/35"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                      {note.type.replace("_", " ")}
                    </span>
                    <span className="text-[11px] text-slate-400">{formatDate(note.created_at)}</span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-slate-900">{note.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{note.message}</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    {note.href ? (
                      <Link
                        href={note.href}
                        className="text-xs font-bold text-brand hover:text-brand-dark"
                      >
                        Open →
                      </Link>
                    ) : (
                      <span />
                    )}
                    {!note.is_read ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            const fd = new FormData();
                            fd.append("id", note.id);
                            await markNotificationReadAction(fd);
                          })
                        }
                        className={buttonClass("ghost", "sm", "h-7 px-2 text-xs")}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark read
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
