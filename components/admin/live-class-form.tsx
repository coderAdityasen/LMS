"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Video } from "lucide-react";
import { Field, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { createLiveClassAction } from "@/lib/actions/live-classes";
import type { CourseView } from "@/lib/types";

export function LiveClassForm({ courses }: { courses: CourseView[] }) {
  const [state, action] = useActionState(createLiveClassAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Live class scheduled.");
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={action}
      className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
    >
      <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
          <Video className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">Schedule Live Zoom Class</h2>
          <p className="text-xs text-slate-500">
            Publish upcoming session timings, teacher details, Zoom ID, and join link.
          </p>
        </div>
      </div>

      {state.error ? (
        <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Course Scope">
          <select
            name="course_id"
            defaultValue=""
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
          >
            <option value="">All Learners (Open / Global Session)</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Session Title">
          <Input name="title" required placeholder="e.g. Live AWS Architecture Q&A & Lab Walkthrough" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Teacher Name">
          <Input name="teacher_name" required placeholder="e.g. Sarah Jenkins" />
        </Field>
        <Field label="Teacher Title" hint="Optional">
          <Input name="teacher_title" placeholder="e.g. Principal Cloud Architect" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Start Date & Time">
          <Input name="starts_at" type="datetime-local" required />
        </Field>
        <Field label="Duration (minutes)">
          <Input name="duration_minutes" type="number" min="10" max="600" defaultValue={60} required />
        </Field>
        <Field label="Initial Status">
          <select
            name="status"
            defaultValue="scheduled"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
          >
            <option value="scheduled">Scheduled</option>
            <option value="live">Live Now</option>
            <option value="completed">Completed</option>
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Zoom Meeting Number" hint="Displayed on student cards">
          <Input name="zoom_meeting_number" placeholder="e.g. 845 9201 3340" />
        </Field>
        <Field label="Zoom Passcode" hint="Optional">
          <Input name="zoom_passcode" placeholder="e.g. 928174" />
        </Field>
        <Field label="Zoom Join URL" hint="Protected by enrollment">
          <Input name="zoom_join_url" type="url" placeholder="https://zoom.us/j/..." />
        </Field>
      </div>

      <Field label="Description & Agenda" hint="Optional">
        <Textarea name="description" rows={2} placeholder="Topics covered and prerequisites for the live session..." />
      </Field>

      <Field label="Recording URL" hint="Optional (fill once completed)">
        <Input name="recording_url" type="url" placeholder="https://..." />
      </Field>

      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs font-semibold text-slate-700">
        <input
          type="checkbox"
          name="notify_students"
          defaultChecked
          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
        />
        <span>Send an alert notification to enrolled students immediately</span>
      </label>

      <div className="flex justify-end">
        <SubmitButton pendingLabel="Scheduling Class...">Schedule Live Class</SubmitButton>
      </div>
    </form>
  );
}
