"use client";

import { Megaphone, Trash2 } from "lucide-react";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { deleteAnnouncementAction } from "@/lib/actions/announcements";
import type { AnnouncementItem } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

export function AnnouncementList({ items }: { items: AnnouncementItem[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
        <Megaphone className="mx-auto h-9 w-9 text-slate-300" />
        <h3 className="mt-3 text-base font-bold text-slate-900">No announcements published yet</h3>
        <p className="mt-1 text-xs text-slate-500">
          Published updates and deadlines will appear here and notify students automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Published Notices &amp; Deadlines</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {items.length} {items.length === 1 ? "Notice" : "Notices"}
        </span>
      </div>

      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {items.map((item) => (
          <article key={item.id} className="flex items-start justify-between gap-4 p-5">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                  {item.course_title}
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-amber-800">
                  {item.category.replace("_", " ")}
                </span>
                <span className="text-xs text-slate-400">{formatDateTime(item.published_at)}</span>
                {item.due_at ? (
                  <span className="text-xs font-semibold text-rose-600">
                    Due: {formatDateTime(item.due_at)}
                  </span>
                ) : null}
              </div>
              <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
              <p className="text-xs leading-relaxed text-slate-600">{item.body}</p>
            </div>

            <ConfirmForm action={deleteAnnouncementAction} message={`Delete "${item.title}"?`}>
              <input type="hidden" name="id" value={item.id} />
              <button
                type="submit"
                title="Delete notice"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </ConfirmForm>
          </article>
        ))}
      </div>
    </div>
  );
}
