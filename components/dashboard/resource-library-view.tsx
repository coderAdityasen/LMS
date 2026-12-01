"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BookMarked,
  ClipboardList,
  Download,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Lock,
  Search,
  StickyNote,
} from "lucide-react";
import type { ResourceItem, ResourceType } from "@/lib/types";
import { buttonClass } from "@/lib/ui";
import { formatBytes, formatDate, formatPrice } from "@/lib/utils";

type TypeFilter = "all" | ResourceType;

const TYPE_META: Record<
  ResourceType,
  { label: string; badgeClass: string; icon: typeof FileText }
> = {
  notes: {
    label: "Notes",
    badgeClass: "border-purple-200 bg-brand-soft text-brand",
    icon: StickyNote,
  },
  pdf: {
    label: "PDF",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-700",
    icon: FileText,
  },
  ebook: {
    label: "E-book",
    badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-700",
    icon: BookMarked,
  },
  practice_sheet: {
    label: "Practice Sheet",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: FileSpreadsheet,
  },
};

export function ResourceLibraryView({
  resources,
  subjects,
  supported,
  isAdmin,
}: {
  resources: ResourceItem[];
  subjects: string[];
  supported: boolean;
  isAdmin: boolean;
}) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");

  const counts = useMemo(() => {
    const map: Record<TypeFilter, number> = {
      all: resources.length,
      notes: 0,
      pdf: 0,
      ebook: 0,
      practice_sheet: 0,
    };
    for (const item of resources) {
      map[item.resource_type] += 1;
    }
    return map;
  }, [resources]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((item) => {
      if (typeFilter !== "all" && item.resource_type !== typeFilter) return false;
      if (subjectFilter !== "all" && item.subject !== subjectFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.course_title.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q))
      );
    });
  }, [resources, query, typeFilter, subjectFilter]);

  return (
    <div className="space-y-6">
      {!supported && isAdmin ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Database migration pending:</strong> Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
            supabase/migrations/004_resource_library.sql
          </code>{" "}
          in Supabase SQL Editor to enable the Resource Library and private storage bucket.
        </div>
      ) : null}

      {/* Search & Resource Type Tabs */}
      <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes, e-books, practice sheets, or subjects..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-xs outline-none transition focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: "All Materials" },
                { id: "notes", label: "Notes" },
                { id: "pdf", label: "PDFs" },
                { id: "ebook", label: "E-books" },
                { id: "practice_sheet", label: "Practice Sheets" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  typeFilter === tab.id
                    ? "bg-brand text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab.label} ({counts[tab.id]})
              </button>
            ))}
          </div>
        </div>

        {/* Subject Pills */}
        {subjects.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Subjects:
            </span>
            <button
              type="button"
              onClick={() => setSubjectFilter("all")}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                subjectFilter === "all"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All Subjects
            </button>
            {subjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSubjectFilter(subj)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  subjectFilter === subj
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-xs">
          <FolderOpen className="mx-auto h-9 w-9 text-slate-300" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            {resources.length === 0
              ? "No study materials published yet"
              : "No materials match your filters"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            {resources.length === 0
              ? "Subject notes, e-books, PDFs, and practice sheets uploaded for your courses or open library will appear here."
              : "Try clearing the search query or selecting another subject or resource type."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const meta = TYPE_META[item.resource_type];
            const Icon = meta.icon;
            const sizeLabel = formatBytes(item.file_size_bytes);

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-purple-200"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        {item.subject}
                      </span>
                    </div>
                    {item.is_free ? (
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        Free
                      </span>
                    ) : null}
                  </div>

                  <h2 className="mt-3 text-base font-bold text-slate-900">{item.title}</h2>
                  <p className="mt-0.5 text-xs font-medium text-indigo-600">
                    {item.course_id ? item.course_title : "Open Study Library"}
                  </p>
                  {item.description ? (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    {sizeLabel ? <span>{sizeLabel}</span> : null}
                    {sizeLabel ? <span>·</span> : null}
                    <span>{formatDate(item.created_at)}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <ClipboardList className="h-3 w-3" />
                      {item.download_count} download{item.download_count === 1 ? "" : "s"}
                    </span>
                  </div>

                  {item.can_download ? (
                    <a
                      href={`/api/resources/${item.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonClass("primary", "sm")}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </a>
                  ) : item.price > 0 ? (
                    <Link
                      href={`/resources/${item.id}/checkout`}
                      className={buttonClass("primary", "sm")}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Unlock · {formatPrice(item.price)}</span>
                    </Link>
                  ) : item.course_id ? (
                    <Link
                      href={`/courses/${item.course_id}`}
                      className={buttonClass("outline", "sm")}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Enroll to unlock</span>
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                      <Lock className="h-3.5 w-3.5" />
                      Locked resource
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
