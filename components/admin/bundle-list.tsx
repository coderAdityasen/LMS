"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import {
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  Layers,
  Loader2,
  PlayCircle,
  Trash2,
  Video,
} from "lucide-react";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { deleteBundleAction, toggleBundlePublishAction } from "@/lib/actions/bundles";
import type { BundleItem } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

function PublishButton({ isPublished }: { isPublished: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
    >
      {pending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
      ) : isPublished ? (
        <EyeOff className="h-3.5 w-3.5 text-slate-400" />
      ) : (
        <Eye className="h-3.5 w-3.5 text-emerald-600" />
      )}
      <span>{isPublished ? "Unpublish" : "Publish"}</span>
    </button>
  );
}

function DeleteButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
    >
      {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
      <span>Delete</span>
    </button>
  );
}

export function BundleList({ items }: { items: BundleItem[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
        <Layers className="mx-auto h-10 w-10 text-slate-300" />
        <h3 className="mt-3 text-base font-bold text-slate-900">No bundled packages created yet</h3>
        <p className="mt-1 text-xs text-slate-500">
          Bundle courses, live classes, recordings, and study materials together above.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Marketplace Bundles</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {items.length} {items.length === 1 ? "package" : "packages"}
        </span>
      </div>

      <div className="space-y-3">
        {items.map((bundle) => (
          <article
            key={bundle.id}
            className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-bold text-slate-900">{bundle.title}</span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                  {formatPrice(bundle.price)}
                </span>
                {bundle.compare_at_price && bundle.compare_at_price > bundle.price ? (
                  <span className="text-xs text-slate-400 line-through">
                    {formatPrice(bundle.compare_at_price)}
                  </span>
                ) : null}
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    bundle.is_published
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {bundle.is_published ? "Published" : "Draft"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-600">
                {bundle.includes_live_classes ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5">
                    <Video className="h-3 w-3 text-indigo-600" /> Live Classes
                  </span>
                ) : null}
                {bundle.includes_recordings ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5">
                    <PlayCircle className="h-3 w-3 text-indigo-600" /> Recordings
                  </span>
                ) : null}
                {bundle.includes_resources ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5">
                    <FolderOpen className="h-3 w-3 text-indigo-600" /> Resources
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {bundle.courses.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                  >
                    {c.title}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href={`/bundles/${bundle.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                <span>Preview</span>
              </Link>

              <form action={toggleBundlePublishAction}>
                <input type="hidden" name="id" value={bundle.id} />
                <input type="hidden" name="is_published" value={String(!bundle.is_published)} />
                <PublishButton isPublished={bundle.is_published} />
              </form>

              <ConfirmForm
                action={deleteBundleAction}
                message={`Delete bundled package "${bundle.title}"?`}
              >
                <input type="hidden" name="id" value={bundle.id} />
                <DeleteButton />
              </ConfirmForm>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
