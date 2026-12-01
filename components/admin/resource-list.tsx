"use client";

import { toast } from "sonner";
import { Download, Eye, EyeOff, FolderOpen, Trash2 } from "lucide-react";
import { ConfirmForm } from "@/components/ui/confirm-form";
import {
  deleteResourceAction,
  toggleResourcePublishAction,
} from "@/lib/actions/resources";
import type { ResourceItem } from "@/lib/types";
import { formatBytes, formatDate } from "@/lib/utils";

export function ResourceList({ items }: { items: ResourceItem[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
        <FolderOpen className="mx-auto h-9 w-9 text-slate-300" />
        <h3 className="mt-3 text-base font-bold text-slate-900">No resources uploaded yet</h3>
        <p className="mt-1 text-xs text-slate-500">
          Uploaded notes, PDFs, e-books, and practice sheets will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Uploaded Resources</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {items.length} {items.length === 1 ? "Material" : "Materials"}
        </span>
      </div>

      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {items.map((item) => {
          const sizeLabel = formatBytes(item.file_size_bytes);
          return (
            <article
              key={item.id}
              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-brand">
                    {item.resource_type.replace("_", " ")}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    {item.subject}
                  </span>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    {item.course_id ? item.course_title : "Open Library"}
                  </span>
                  {item.is_free ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                      Free
                    </span>
                  ) : null}
                  {!item.is_published ? (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                      Draft
                    </span>
                  ) : null}
                </div>

                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                {item.description ? (
                  <p className="line-clamp-1 text-xs text-slate-500">{item.description}</p>
                ) : null}

                <p className="text-[11px] text-slate-400">
                  {item.file_name ? `${item.file_name} · ` : ""}
                  {sizeLabel ? `${sizeLabel} · ` : ""}
                  {item.download_count} download{item.download_count === 1 ? "" : "s"} ·{" "}
                  {formatDate(item.created_at)}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <a
                  href={`/api/resources/${item.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </a>

                <form
                  action={async (fd) => {
                    await toggleResourcePublishAction(fd);
                    toast.success(item.is_published ? "Moved to draft." : "Published.");
                  }}
                >
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="is_published" value={String(!item.is_published)} />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {item.is_published ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Unpublish</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Publish</span>
                      </>
                    )}
                  </button>
                </form>

                <ConfirmForm action={deleteResourceAction} message={`Delete "${item.title}"?`}>
                  <input type="hidden" name="id" value={item.id} />
                  <button
                    type="submit"
                    title="Delete resource"
                    className="grid h-8 w-8 place-items-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </ConfirmForm>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
