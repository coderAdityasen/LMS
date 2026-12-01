"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Layers } from "lucide-react";
import { Field, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { createBundleAction } from "@/lib/actions/bundles";

export function BundleForm({
  courses,
}: {
  courses: { id: string; title: string; price: number }[];
}) {
  const [state, action] = useActionState(createBundleAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Bundle created.");
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={action}
      className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
    >
      <div className="border-b border-slate-100 pb-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Layers className="h-5 w-5 text-indigo-600" />
          <span>Create Bundled Package</span>
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Combine multiple courses with live Zoom classes, recorded lessons, and study resources at one bundle rate.
        </p>
      </div>

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bundle Title">
          <Input name="title" required placeholder="e.g. Cloud & DevOps Career Accelerator" />
        </Field>
        <Field label="URL Slug (Optional)" hint="Auto-generated from title if omitted.">
          <Input name="slug" placeholder="e.g. cloud-devops-accelerator" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Bundle Price ($)">
          <Input name="price" type="number" min="0" step="0.01" defaultValue="149" required />
        </Field>
        <Field label="Compare-at Value ($)" hint="Optional crossed-out total">
          <Input name="compare_at_price" type="number" min="0" step="0.01" placeholder="e.g. 299" />
        </Field>
        <Field label="Cover Image URL (Optional)">
          <Input name="thumbnail_url" type="url" placeholder="https://..." />
        </Field>
      </div>

      <Field label="Package Description">
        <Textarea
          name="description"
          rows={3}
          placeholder="Summarize included workshops, mentorship, recordings, and capstone labs..."
        />
      </Field>

      <div>
        <p className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
          Select Courses Included in Bundle
        </p>
        {courses.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
            Publish at least one course first to attach it to a bundle.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <label
                key={course.id}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs transition hover:border-indigo-300 hover:bg-white"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <input
                    type="checkbox"
                    name="course_ids"
                    value={course.id}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                  />
                  <span className="truncate font-semibold text-slate-800">{course.title}</span>
                </span>
                <span className="shrink-0 font-semibold text-slate-500">${course.price}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-5 border-t border-slate-100 pt-4">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            name="includes_live_classes"
            defaultChecked
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          <span>Includes Live Classes</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            name="includes_recordings"
            defaultChecked
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          <span>Includes Recorded Content</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            name="includes_resources"
            defaultChecked
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          <span>Includes Study Resources</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            name="is_published"
            defaultChecked
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          <span>Published</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            name="notify_students"
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          <span>Notify students</span>
        </label>
      </div>

      <div className="flex justify-end">
        <SubmitButton pendingLabel="Saving Bundle..." disabled={courses.length === 0}>
          Create Bundle Package
        </SubmitButton>
      </div>
    </form>
  );
}
