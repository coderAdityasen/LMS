"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  HelpCircle,
  Loader2,
  PlusCircle,
  Trash2,
  Users,
} from "lucide-react";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { Field, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  addAssessmentQuestionAction,
  deleteAssessmentQuestionAction,
  gradeSubmissionAction,
} from "@/lib/actions/assessments";
import type {
  AssessmentItem,
  AssessmentQuestionAdmin,
  AssessmentSubmissionItem,
  QuestionType,
} from "@/lib/types";
import { formatBytes, formatDateTime } from "@/lib/utils";

function DeleteQuestionButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      title="Remove question"
      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
    >
      {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
      <span>Remove</span>
    </button>
  );
}

function GradeSubmissionForm({
  submission,
  assessment,
}: {
  submission: AssessmentSubmissionItem;
  assessment: AssessmentItem;
}) {
  const [state, action] = useActionState(gradeSubmissionAction, {});

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Marks & feedback saved.");
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  return (
    <form action={action} className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <input type="hidden" name="submission_id" value={submission.id} />
      <input type="hidden" name="assessment_id" value={assessment.id} />

      <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
        <Field label={`Marks (max ${assessment.max_score})`}>
          <Input
            name="score"
            type="number"
            min="0"
            max={assessment.max_score}
            step="0.5"
            required
            defaultValue={submission.score ?? assessment.passing_score}
          />
        </Field>
        <Field label="Instructor Feedback">
          <Input
            name="feedback"
            defaultValue={submission.feedback ?? ""}
            placeholder="Write constructive feedback for the student..."
          />
        </Field>
      </div>

      <div className="flex justify-end">
        <SubmitButton size="sm" pendingLabel="Saving Grade...">
          {submission.graded_at ? "Update Grade & Notify" : "Save Grade & Notify"}
        </SubmitButton>
      </div>
    </form>
  );
}

export function AssessmentDetailManager({
  assessment,
  questions,
  submissions,
}: {
  assessment: AssessmentItem;
  questions: AssessmentQuestionAdmin[];
  submissions: AssessmentSubmissionItem[];
}) {
  const [qState, qAction] = useActionState(addAssessmentQuestionAction, {});
  const [questionType, setQuestionType] = useState<QuestionType>("mcq");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (qState.ok) {
      toast.success(qState.message ?? "Question added.");
      formRef.current?.reset();
      setQuestionType("mcq");
    }
  }, [qState]);

  const questionMap = new Map(questions.map((q) => [q.id, q] as const));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin/assessments"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Assessments</span>
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {assessment.title}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 sm:text-sm">
            <span className="font-semibold text-indigo-600">{assessment.course_title}</span>
            <span>·</span>
            <span className="capitalize">{assessment.type}</span>
            <span>·</span>
            <span>
              Passing {assessment.passing_score}/{assessment.max_score}
            </span>
            {assessment.lesson_title ? (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Completes: {assessment.lesson_title}
                </span>
              </>
            ) : null}
          </p>
        </div>

        <Link
          href={`/dashboard/assessments/${assessment.id}`}
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
        >
          <span>Preview Student View</span>
        </Link>
      </div>

      {/* Quiz Builder Section */}
      {assessment.type === "quiz" ? (
        <section className="space-y-5">
          <form
            ref={formRef}
            action={qAction}
            className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <PlusCircle className="h-5 w-5 text-indigo-600" />
                <span>Add Quiz Question</span>
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                {questions.length} added
              </span>
            </div>

            {qState.error ? (
              <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                {qState.error}
              </p>
            ) : null}

            <input type="hidden" name="assessment_id" value={assessment.id} />

            <Field label="Question Prompt">
              <Textarea
                name="prompt"
                required
                rows={2}
                placeholder="Write a clear question prompt..."
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Question Type">
                <select
                  name="question_type"
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value as QuestionType)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
                >
                  <option value="mcq">Multiple Choice (Single)</option>
                  <option value="multi_select">Multi-Select</option>
                  <option value="short_answer">Short Answer</option>
                </select>
              </Field>

              <Field label="Points">
                <Input name="points" type="number" min="1" max="1000" step="0.5" defaultValue="10" required />
              </Field>

              <Field label="Display Order">
                <Input name="sort_order" type="number" min="0" max="999" defaultValue={questions.length + 1} />
              </Field>
            </div>

            {questionType !== "short_answer" ? (
              <Field label="Answer Choices (One per line)">
                <Textarea
                  name="options_text"
                  required
                  rows={4}
                  placeholder={"Option A\nOption B\nOption C\nOption D"}
                />
              </Field>
            ) : null}

            <Field
              label={
                questionType === "mcq"
                  ? "Exact Correct Option"
                  : questionType === "multi_select"
                  ? "Exact Correct Options (One per line or separated with |)"
                  : "Accepted Answers (Optional)"
              }
              hint={
                questionType === "short_answer"
                  ? "Leave blank to require manual instructor grading, or separate valid exact answers with |"
                  : "Must match option text exactly."
              }
            >
              <Textarea
                name="correct_answer"
                required={questionType !== "short_answer"}
                rows={questionType === "multi_select" ? 2 : 1}
                placeholder={
                  questionType === "multi_select"
                    ? "Option A | Option C"
                    : questionType === "mcq"
                    ? "Option A"
                    : "Optional accepted answer | alternative"
                }
              />
            </Field>

            <div className="flex justify-end">
              <SubmitButton pendingLabel="Adding Question...">Add Question</SubmitButton>
            </div>
          </form>

          {questions.length > 0 ? (
            <div className="space-y-3">
              {questions.map((q, idx) => (
                <article
                  key={q.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <HelpCircle className="h-4 w-4 text-indigo-600" />
                        <span className="text-xs font-bold uppercase text-indigo-600">
                          Q{idx + 1} · {q.question_type.replace("_", " ")} · {q.points} pts
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-slate-900">{q.prompt}</p>
                    </div>

                    <ConfirmForm
                      action={deleteAssessmentQuestionAction}
                      message="Remove this question from the quiz?"
                    >
                      <input type="hidden" name="question_id" value={q.id} />
                      <input type="hidden" name="assessment_id" value={assessment.id} />
                      <DeleteQuestionButton />
                    </ConfirmForm>
                  </div>

                  {q.options.length > 0 ? (
                    <ul className="flex flex-wrap gap-2 pt-1">
                      {q.options.map((opt) => (
                        <li
                          key={opt}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                        >
                          {opt}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <p className="text-xs text-emerald-700 font-semibold">
                    Answer key:{" "}
                    {Array.isArray(q.correct_answer)
                      ? q.correct_answer.join(", ") || "Manual review"
                      : q.correct_answer || "Manual instructor grading"}
                  </p>
                </article>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Learner Submissions & Grading Queue */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Users className="h-5 w-5 text-indigo-600" />
            <span>Learner Submissions ({submissions.length})</span>
          </h2>
          {submissions.some((s) => s.status === "submitted") ? (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              {submissions.filter((s) => s.status === "submitted").length} pending review
            </span>
          ) : null}
        </div>

        {submissions.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
            No learner submissions received yet.
          </p>
        ) : (
          <div className="space-y-4">
            {submissions.map((sub) => (
              <article
                key={sub.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {sub.student_name}{" "}
                      <span className="font-normal text-slate-500">({sub.student_email || sub.user_id})</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Attempt #{sub.attempt_number} · Submitted {formatDateTime(sub.submitted_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        sub.status === "passed"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : sub.status === "failed"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {sub.status}
                    </span>
                    <span className="text-sm font-extrabold text-slate-900">
                      {sub.score !== null ? `${sub.score}/${assessment.max_score}` : "Ungraded"}
                    </span>
                  </div>
                </div>

                {sub.submission_text ? (
                  <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 whitespace-pre-line">
                    {sub.submission_text}
                  </div>
                ) : null}

                {sub.answers ? (
                  <div className="space-y-1.5 rounded-xl bg-slate-50 p-3.5 text-xs">
                    {Object.entries(sub.answers).map(([qId, ans]) => (
                      <div key={qId} className="flex flex-col gap-0.5 border-b border-slate-200/60 pb-1.5 last:border-b-0 last:pb-0">
                        <span className="font-semibold text-slate-800">
                          {questionMap.get(qId)?.prompt ?? `Question ${qId}`}
                        </span>
                        <span className="text-slate-600">
                          Answer: {Array.isArray(ans) ? ans.join(", ") : ans || "(blank)"}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {sub.file_path ? (
                  <div>
                    <a
                      href={`/api/submissions/${sub.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5 text-indigo-600" />
                      <span>
                        {sub.file_name || "Download deliverable"}
                        {sub.file_size_bytes ? ` (${formatBytes(sub.file_size_bytes)})` : ""}
                      </span>
                    </a>
                  </div>
                ) : null}

                <GradeSubmissionForm submission={sub} assessment={assessment} />
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
