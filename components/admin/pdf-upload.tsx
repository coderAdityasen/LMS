"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, FileUp, UploadCloud } from "lucide-react";
import { Field, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { uploadPdfAction } from "@/lib/actions/pdfs";

export function PdfUpload({ courseId }: { courseId: string }) {
  const [state, action] = useActionState(uploadPdfAction, {});
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [lessonType, setLessonType] = useState<"pdf" | "video" | "hybrid">("pdf");
  const [completionMode, setCompletionMode] = useState<"manual" | "assessment">("manual");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Lesson added.");
      formRef.current?.reset();
      setSelectedFileName(null);
      setLessonType("pdf");
      setCompletionMode("manual");
    }
  }, [state]);

  const needsPdf = lessonType === "pdf" || lessonType === "hybrid";
  const needsVideo = lessonType === "video" || lessonType === "hybrid";

  return (
    <form
      ref={formRef}
      action={action}
      className="space-y-5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <UploadCloud className="h-5 w-5 text-indigo-600" />
            <span>Create Lesson / Upload Reading</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Add PDF readings, recorded videos, and choose how students complete this lesson.
          </p>
        </div>
        <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
          Max 15 MB PDF
        </span>
      </div>

      {state.error ? (
        <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}

      <input type="hidden" name="course_id" value={courseId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Module / Chapter Name">
          <Input name="module_title" required placeholder="e.g. Module 1 · Core Fundamentals" />
        </Field>
        <Field label="Lesson Title">
          <Input name="title" required placeholder="e.g. Introduction to Architecture Patterns" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Lesson Format">
          <select
            name="lesson_type"
            value={lessonType}
            onChange={(e) => setLessonType(e.target.value as "pdf" | "video" | "hybrid")}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
          >
            <option value="pdf">PDF Reading</option>
            <option value="video">Recorded Video</option>
            <option value="hybrid">Video + PDF</option>
          </select>
        </Field>

        <Field label="Completion Rule" hint="Assessment completion links to Phase 4 quizzes.">
          <select
            name="completion_mode"
            value={completionMode}
            onChange={(e) => setCompletionMode(e.target.value as "manual" | "assessment")}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
          >
            <option value="manual">Manual Check-off</option>
            <option value="assessment">Assessment-Based</option>
          </select>
        </Field>

        <Field label="Estimated Duration (mins)" hint="Optional">
          <Input name="duration_minutes" type="number" min="0" max="1000" placeholder="e.g. 25" />
        </Field>
      </div>

      {needsVideo ? (
        <Field
          label="Recorded Video URL"
          hint="Direct MP4/WebM URL or YouTube/Vimeo link."
        >
          <Input
            name="video_url"
            type="url"
            required={needsVideo}
            placeholder="https://..."
          />
        </Field>
      ) : null}

      <Field label="Lesson Summary & Notes" hint="Optional summary displayed above the lesson player.">
        <Textarea name="summary" placeholder="Key takeaways or instructions for this lesson..." rows={2} />
      </Field>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
          {needsPdf ? "Choose PDF File" : "Optional Handout PDF"}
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
              "Click to browse or drop your PDF document here"
            )}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">PDF documents only, up to 15 MB</p>
          <input
            name="file"
            type="file"
            accept="application/pdf,.pdf"
            required={needsPdf}
            onChange={(e) => {
              const file = e.target.files?.[0];
              setSelectedFileName(file ? file.name : null);
            }}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <SubmitButton pendingLabel="Saving Lesson...">Save &amp; Add Lesson</SubmitButton>
      </div>
    </form>
  );
}
