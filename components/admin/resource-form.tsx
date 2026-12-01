"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, FileUp, FolderOpen } from "lucide-react";
import { Field, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { CATEGORIES } from "@/lib/catalog";
import { createResourceAction } from "@/lib/actions/resources";
import type { CourseView } from "@/lib/types";

export function ResourceForm({ courses }: { courses: CourseView[] }) {
  const [state, action] = useActionState(createResourceAction, {});
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [isFree, setIsFree] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Resource added.");
      formRef.current?.reset();
      setSelectedFileName(null);
      setIsFree(true);
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={action}
      className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-purple-50 text-brand">
            <FolderOpen className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Upload Study Material</h2>
            <p className="text-xs text-slate-500">
              Add subject-wise notes, PDFs, e-books, and practice sheets to the Resource Library.
            </p>
          </div>
        </div>
        <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
          Max 25 MB
        </span>
      </div>

      {state.error ? (
        <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Course Scope">
          <select
            name="course_id"
            defaultValue=""
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
          >
            <option value="">Open / Standalone Resource</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Subject">
          <Input
            name="subject"
            list="resource-subject-suggestions"
            required
            placeholder="e.g. Cloud, Cyber Security, AWS..."
          />
          <datalist id="resource-subject-suggestions">
            {CATEGORIES.map((c) => (
              <option key={c.name} value={c.name} />
            ))}
          </datalist>
        </Field>

        <Field label="Material Type">
          <select
            name="resource_type"
            defaultValue="notes"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
          >
            <option value="notes">Subject Notes</option>
            <option value="pdf">PDF Guide</option>
            <option value="ebook">E-book</option>
            <option value="practice_sheet">Practice Sheet</option>
          </select>
        </Field>
      </div>

      <Field label="Resource Title">
        <Input name="title" required placeholder="e.g. AWS SAA-C03 Architecture Cheat Sheet & Notes" />
      </Field>

      <Field label="Description" hint="Optional summary shown on the Resource Library card">
        <Textarea
          name="description"
          rows={2}
          placeholder="Outline what topics, practice questions, or chapters this material covers..."
        />
      </Field>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
          Upload File (PDF, E-book, Docs, Slides, Spreadsheets, ZIP)
        </label>
        <div className="relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 transition-colors hover:border-indigo-400 hover:bg-indigo-50/20">
          <FileUp className="h-8 w-8 text-indigo-500" />
          <p className="mt-2 text-xs font-bold text-slate-800">
            {selectedFileName ? (
              <span className="flex items-center gap-1.5 text-indigo-600">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                {selectedFileName}
              </span>
            ) : (
              "Click to browse or drop your study file here"
            )}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            PDF, EPUB, DOC/DOCX, PPT/PPTX, XLS/XLSX, CSV, TXT, MD, or ZIP up to 25 MB
          </p>
          <input
            name="file"
            type="file"
            accept=".pdf,.epub,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.md,.zip"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setSelectedFileName(file ? file.name : null);
            }}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </div>
      </div>

      <Field
        label="Or External Resource URL"
        hint="Optional if you are uploading a file above"
      >
        <Input name="external_url" type="url" placeholder="https://..." />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            name="is_free"
            checked={isFree}
            onChange={(e) => setIsFree(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
          />
          <span>Free for all learners</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            name="is_published"
            defaultChecked
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
          />
          <span>Publish immediately</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            name="notify_students"
            defaultChecked
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
          />
          <span>Notify students</span>
        </label>
      </div>

      {!isFree ? (
        <Field label="Standalone Price (USD)" hint="Optional — 0 restricts to enrolled course learners">
          <Input name="price" type="number" min="0" step="0.01" defaultValue={0} />
        </Field>
      ) : null}

      <div className="flex justify-end">
        <SubmitButton pendingLabel="Uploading Resource...">Upload &amp; Save Resource</SubmitButton>
      </div>
    </form>
  );
}
