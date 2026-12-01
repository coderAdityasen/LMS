"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import {
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Loader2,
  Settings2,
  Trash2,
} from "lucide-react";
import { ConfirmForm } from "@/components/ui/confirm-form";
import {
  deleteAssessmentAction,
  toggleAssessmentPublishAction,
} from "@/lib/actions/assessments";
import type { AssessmentItem } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

function DeleteButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      title="Delete assessment"
      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
    >
      {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
      <span>Delete</span>
    </button>
  );
}

function PublishButton({ isPublished }: { isPublished: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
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

export function AssessmentList({ items }: { items: AssessmentItem[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
        <ClipboardCheck className="mx-auto h-10 w-10 text-slate-300" />
        <h3 className="mt-3 text-base font-bold text-slate-900">No assessments created yet</h3>
        <p className="mt-1 text-xs text-slate-500">
          Create your first quiz or assignment above, then add questions or grade learner deliverables.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Assessments &amp; Grading Queue</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {items.length} {items.length === 1 ? "assessment" : "assessments"}
        </span>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                    item.type === "quiz"
                      ? "border-purple-200 bg-brand-soft text-brand"
                      : "border-indigo-200 bg-indigo-50 text-indigo-700"
                  }`}
                >
                  {item.type === "quiz" ? (
                    <HelpCircle className="h-3 w-3" />
                  ) : (
                    <FileText className="h-3 w-3" />
                  )}
                  {item.type}
                </span>

                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  {item.course_title}
                </span>

                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    item.is_published
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {item.is_published ? "Published" : "Draft"}
                </span>

                {(item.pending_count ?? 0) > 0 ? (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    {item.pending_count} awaiting review
                  </span>
                ) : null}
              </div>

              <h3 className="text-base font-bold text-slate-900">{item.title}</h3>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  Pass: {item.passing_score}/{item.max_score}
                </span>
                {item.type === "quiz" ? <span>{item.question_count ?? 0} questions</span> : null}
                <span>{item.submission_count ?? 0} submissions</span>
                {item.due_at ? <span>Due {formatDateTime(item.due_at)}</span> : null}
                {item.lesson_title ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Completes: {item.lesson_title}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href={`/admin/assessments/${item.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>{item.type === "quiz" ? "Questions & Grade" : "Submissions & Grade"}</span>
              </Link>

              <form action={toggleAssessmentPublishAction}>
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="is_published" value={String(!item.is_published)} />
                <PublishButton isPublished={item.is_published} />
              </form>

              <ConfirmForm
                action={deleteAssessmentAction}
                message={`Delete "${item.title}" and all learner submissions?`}
              >
                <input type="hidden" name="id" value={item.id} />
                <DeleteButton />
              </ConfirmForm>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
