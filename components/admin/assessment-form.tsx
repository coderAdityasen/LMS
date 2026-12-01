"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ClipboardList } from "lucide-react";
import { Field, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { createAssessmentAction } from "@/lib/actions/assessments";

type LessonOption = {
  id: string;
  title: string;
  module_title: string;
  completion_mode?: string;
};

export function AssessmentForm({
  courses,
  lessonsByCourse,
  defaultCourseId,
}: {
  courses: { id: string; title: string }[];
  lessonsByCourse: Record<string, LessonOption[]>;
  defaultCourseId?: string;
}) {
  const [state, action] = useActionState(createAssessmentAction, {});
  const [selectedCourseId, setSelectedCourseId] = useState(
    defaultCourseId && courses.some((c) => c.id === defaultCourseId)
      ? defaultCourseId
      : courses[0]?.id ?? "",
  );
  const [assessmentType, setAssessmentType] = useState<"quiz" | "assignment">("quiz");
  const formRef = useRef<HTMLFormElement>(null);

  const lessons = useMemo(
    () => (selectedCourseId ? lessonsByCourse[selectedCourseId] ?? [] : []),
    [selectedCourseId, lessonsByCourse],
  );

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Assessment created.");
      formRef.current?.reset();
      setAssessmentType("quiz");
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={action}
      className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ClipboardList className="h-5 w-5 text-indigo-600" />
            <span>Create Quiz or Assignment</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Attach an assessment to a course and optionally link a lesson for automatic completion upon passing.
          </p>
        </div>
      </div>

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Course">
          <select
            name="course_id"
            required
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
          >
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Assessment Type">
          <select
            name="type"
            value={assessmentType}
            onChange={(e) => setAssessmentType(e.target.value as "quiz" | "assignment")}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
          >
            <option value="quiz">Interactive Quiz</option>
            <option value="assignment">Written / File Assignment</option>
          </select>
        </Field>

        <Field
          label="Link to Lesson (Optional)"
          hint="Passing marks this lesson complete automatically."
        >
          <select
            name="lesson_id"
            defaultValue=""
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
          >
            <option value="">Course-wide assessment</option>
            {lessons.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.module_title} · {lesson.title}
                {lesson.completion_mode === "assessment" ? " (Quiz Required)" : ""}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title">
          <Input
            name="title"
            required
            placeholder={
              assessmentType === "quiz"
                ? "e.g. Module 1 Checkpoint Quiz"
                : "e.g. Cloud Architecture Design Brief"
            }
          />
        </Field>

        <Field label="Due Date & Time (Optional)" hint="Shown on Schedule & Deadlines.">
          <Input name="due_at" type="datetime-local" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Max Marks">
          <Input name="max_score" type="number" min="1" max="1000" step="0.5" defaultValue="100" required />
        </Field>

        <Field label="Passing Marks">
          <Input name="passing_score" type="number" min="0" max="1000" step="0.5" defaultValue="70" required />
        </Field>

        {assessmentType === "quiz" ? (
          <Field label="Time Limit (mins)" hint="Optional suggested timer">
            <Input name="time_limit_minutes" type="number" min="0" max="600" placeholder="e.g. 20" />
          </Field>
        ) : (
          <input type="hidden" name="time_limit_minutes" value="0" />
        )}
      </div>

      <Field label="Instructions / Grading Rubric" hint="Optional guidance shown to students before starting.">
        <Textarea
          name="instructions"
          rows={3}
          placeholder="Outline assessment rules, deliverables, or rubric expectations..."
        />
      </Field>

      <div className="flex flex-wrap items-center gap-6">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            name="is_published"
            defaultChecked
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
          />
          <span>Published (visible to enrolled learners)</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            name="notify_students"
            defaultChecked
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
          />
          <span>Notify enrolled learners</span>
        </label>
      </div>

      <div className="flex justify-end pt-2">
        <SubmitButton pendingLabel="Saving Assessment..." disabled={courses.length === 0}>
          Create Assessment
        </SubmitButton>
      </div>
    </form>
  );
}
