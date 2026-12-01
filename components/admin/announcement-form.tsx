"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Megaphone } from "lucide-react";
import { Field, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { createAnnouncementAction } from "@/lib/actions/announcements";
import type { CourseView } from "@/lib/types";

export function AnnouncementForm({ courses }: { courses: CourseView[] }) {
  const [state, action] = useActionState(createAnnouncementAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Announcement published.");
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
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-600">
          <Megaphone className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">Publish Announcement or Deadline</h2>
          <p className="text-xs text-slate-500">
            Broadcast announcements, new content alerts, and deadlines directly to student calendars and notifications.
          </p>
        </div>
      </div>

      {state.error ? (
        <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Target Audience">
          <select
            name="course_id"
            defaultValue=""
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
          >
            <option value="">All Students (Platform-wide)</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Alert Category">
          <select
            name="category"
            defaultValue="announcement"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
          >
            <option value="announcement">Announcement</option>
            <option value="new_content">New Content Alert</option>
            <option value="deadline">Deadline / Reminder</option>
          </select>
        </Field>
      </div>

      <Field label="Title">
        <Input name="title" required placeholder="e.g. Module 3 Practice Workbook Released" />
      </Field>

      <Field label="Message">
        <Textarea
          name="body"
          rows={3}
          required
          placeholder="Share key details, instructions, or schedule updates for learners..."
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Deadline / Event Date" hint="Optional — pins to the student calendar">
          <Input name="due_at" type="datetime-local" />
        </Field>
        <Field label="Target Link" hint="Optional (e.g. /dashboard/courses/...)">
          <Input name="href" placeholder="/dashboard/courses" />
        </Field>
      </div>

      <div className="flex justify-end">
        <SubmitButton pendingLabel="Publishing...">Publish &amp; Notify Students</SubmitButton>
      </div>
    </form>
  );
}
