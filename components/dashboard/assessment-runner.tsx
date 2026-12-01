"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileUp,
  HelpCircle,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { SubmitButton } from "@/components/ui/submit-button";
import { submitAssignmentAction, submitQuizAction } from "@/lib/actions/assessments";
import type {
  AssessmentItem,
  AssessmentQuestionPublic,
  AssessmentSubmissionItem,
} from "@/lib/types";
import { formatBytes, formatDateTime } from "@/lib/utils";

function badgeForStatus(status: AssessmentSubmissionItem["status"]) {
  if (status === "passed") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "failed") return "border-rose-200 bg-rose-50 text-rose-700";
  if (status === "graded") return "border-indigo-200 bg-indigo-50 text-indigo-700";
  return "border-amber-200 bg-amber-50 text-amber-700";
}

export function AssessmentRunner({
  assessment,
  questions,
  submissions,
  hasPassed,
  bestScore,
}: {
  assessment: AssessmentItem;
  questions: AssessmentQuestionPublic[];
  submissions: AssessmentSubmissionItem[];
  hasPassed: boolean;
  bestScore: number | null;
}) {
  const [quizState, quizAction] = useActionState(submitQuizAction, {});
  const [assignState, assignAction] = useActionState(submitAssignmentAction, {});
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [fileName, setFileName] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(
    assessment.type === "quiz" && assessment.time_limit_minutes
      ? assessment.time_limit_minutes * 60
      : null,
  );

  useEffect(() => {
    if (quizState.ok) {
      toast.success(quizState.message ?? "Quiz submitted.");
    } else if (quizState.error) {
      toast.error(quizState.error);
    }
  }, [quizState]);

  useEffect(() => {
    if (assignState.ok) {
      toast.success(assignState.message ?? "Assignment submitted.");
      setFileName(null);
    } else if (assignState.error) {
      toast.error(assignState.error);
    }
  }, [assignState]);

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [secondsLeft]);

  function setSingleAnswer(questionId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  function toggleMultiAnswer(questionId: string, option: string) {
    setAnswers((prev) => {
      const current = Array.isArray(prev[questionId]) ? (prev[questionId] as string[]) : [];
      const exists = current.includes(option);
      const next = exists ? current.filter((v) => v !== option) : [...current, option];
      return { ...prev, [questionId]: next };
    });
  }

  const scoredHistory = submissions
    .filter((s) => typeof s.score === "number")
    .slice()
    .reverse();
  const firstScore = scoredHistory[0]?.score ?? null;
  const latestScore = scoredHistory[scoredHistory.length - 1]?.score ?? null;
  const improvementDelta =
    firstScore !== null && latestScore !== null && scoredHistory.length > 1
      ? Math.round((latestScore - firstScore) * 100) / 100
      : null;

  const timerDisplay =
    secondsLeft !== null
      ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`
      : null;

  return (
    <div className="space-y-8">
      {/* Header Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard/assessments"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Assignments &amp; Tests</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {timerDisplay !== null ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${
                  secondsLeft === 0
                    ? "border-rose-200 bg-rose-50 text-rose-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {secondsLeft === 0 ? "Suggested time elapsed" : `Suggested time left: ${timerDisplay}`}
              </span>
            ) : null}

            {hasPassed ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                <Award className="h-3.5 w-3.5" />
                Passed ({bestScore}/{assessment.max_score})
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold uppercase text-brand">
            {assessment.type}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {assessment.course_title}
          </span>
          {assessment.lesson_id && assessment.lesson_title ? (
            <Link
              href={`/dashboard/courses/${assessment.course_id}/${assessment.lesson_id}`}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <CheckCircle2 className="h-3 w-3" />
              Linked Lesson: {assessment.lesson_title}
            </Link>
          ) : null}
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {assessment.title}
        </h1>
        {assessment.instructions ? (
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {assessment.instructions}
          </p>
        ) : null}

        <dl className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
          <div>
            <dt className="font-semibold text-slate-400">Passing Threshold</dt>
            <dd className="mt-0.5 font-bold text-slate-900">
              {assessment.passing_score} / {assessment.max_score} marks
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-400">Deadline</dt>
            <dd className="mt-0.5 font-bold text-slate-900">
              {assessment.due_at ? formatDateTime(assessment.due_at) : "Flexible / Self-paced"}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-400">Your Best Score</dt>
            <dd className="mt-0.5 font-bold text-slate-900">
              {bestScore !== null ? `${bestScore} / ${assessment.max_score}` : "Not graded yet"}
            </dd>
          </div>
        </dl>
      </div>

      {/* Assessment Runner Form */}
      {assessment.type === "quiz" ? (
        <form
          action={quizAction}
          className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <HelpCircle className="h-5 w-5 text-brand" />
              <span>Quiz Questions ({questions.length})</span>
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {Object.keys(answers).length} of {questions.length} answered
            </span>
          </div>

          {quizState.error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
              {quizState.error}
            </p>
          ) : null}
          {quizState.ok && quizState.message ? (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              {quizState.message}
            </p>
          ) : null}

          <input type="hidden" name="assessment_id" value={assessment.id} />
          <input type="hidden" name="answers_json" value={JSON.stringify(answers)} />

          {questions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <p className="text-sm font-semibold text-slate-700">No questions published yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Your instructor has not added questions to this quiz yet.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {questions.map((q, idx) => {
                const value = answers[q.id];
                return (
                  <fieldset
                    key={q.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/40 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <legend className="text-sm font-bold text-slate-900">
                        {idx + 1}. {q.prompt}
                      </legend>
                      <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-600 border border-slate-200">
                        {q.points} pts
                      </span>
                    </div>

                    {q.question_type === "mcq" ? (
                      <div className="mt-3 space-y-2">
                        {q.options.map((opt) => (
                          <label
                            key={opt}
                            className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                              value === opt
                                ? "border-brand bg-brand-soft font-semibold text-slate-900"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`q-${q.id}`}
                              checked={value === opt}
                              onChange={() => setSingleAnswer(q.id, opt)}
                              className="h-4 w-4 accent-brand"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    ) : null}

                    {q.question_type === "multi_select" ? (
                      <div className="mt-3 space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Select all that apply
                        </p>
                        {q.options.map((opt) => {
                          const selected = Array.isArray(value) && value.includes(opt);
                          return (
                            <label
                              key={opt}
                              className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                                selected
                                  ? "border-brand bg-brand-soft font-semibold text-slate-900"
                                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={selected}
                                onChange={() => toggleMultiAnswer(q.id, opt)}
                                className="h-4 w-4 accent-brand"
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : null}

                    {q.question_type === "short_answer" ? (
                      <div className="mt-3">
                        <textarea
                          rows={3}
                          value={typeof value === "string" ? value : ""}
                          onChange={(e) => setSingleAnswer(q.id, e.target.value)}
                          placeholder="Type your response here..."
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
                        />
                      </div>
                    ) : null}
                  </fieldset>
                );
              })}

              <div className="flex justify-end pt-2">
                <SubmitButton pendingLabel="Grading Attempt...">
                  {submissions.length > 0 ? "Submit Retake" : "Submit Quiz"}
                </SubmitButton>
              </div>
            </div>
          )}
        </form>
      ) : (
        <form
          action={assignAction}
          className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
        >
          <div className="border-b border-slate-100 pb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ClipboardCheck className="h-5 w-5 text-brand" />
              <span>Submit Assignment Deliverable</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Write notes, share a repository/project link, or attach a document up to 25 MB.
            </p>
          </div>

          {assignState.error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
              {assignState.error}
            </p>
          ) : null}
          {assignState.ok && assignState.message ? (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              {assignState.message}
            </p>
          ) : null}

          <input type="hidden" name="assessment_id" value={assessment.id} />

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Written Submission / Notes
            </label>
            <textarea
              name="submission_text"
              rows={5}
              placeholder="Explain your approach, paste written answers, or summarize your deliverable..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Project / Repository URL (Optional)
            </label>
            <input
              name="external_url"
              type="url"
              placeholder="https://github.com/..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Upload Deliverable File (Optional)
            </label>
            <div className="relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 transition hover:border-brand/50 hover:bg-brand-soft/30">
              <FileUp className="h-7 w-7 text-brand" />
              <p className="mt-2 text-xs font-bold text-slate-800">
                {fileName || "Click to browse or drop PDF, DOCX, ZIP, spreadsheet, or screenshot"}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Stored privately up to 25 MB</p>
              <input
                name="file"
                type="file"
                onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <SubmitButton pendingLabel="Uploading Submission...">
              {submissions.length > 0 ? "Upload Revised Attempt" : "Submit Assignment"}
            </SubmitButton>
          </div>
        </form>
      )}

      {/* Submission History, Marks & Feedback */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <TrendingUp className="h-5 w-5 text-brand" />
            <span>Marks, Feedback &amp; Attempt History ({submissions.length})</span>
          </h2>
          {improvementDelta !== null ? (
            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${
                improvementDelta >= 0
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              {improvementDelta >= 0 ? `+${improvementDelta}` : improvementDelta} marks since attempt #1
            </span>
          ) : null}
        </div>

        {submissions.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
            You haven&apos;t submitted any attempts yet.
          </p>
        ) : (
          <div className="space-y-4">
            {submissions.map((sub) => (
              <article
                key={sub.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        Attempt #{sub.attempt_number}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${badgeForStatus(sub.status)}`}
                      >
                        {sub.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Submitted {formatDateTime(sub.submitted_at)}
                      {sub.graded_at ? ` · Graded ${formatDateTime(sub.graded_at)}` : ""}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-extrabold text-slate-900">
                      {sub.score !== null
                        ? `${sub.score} / ${sub.max_score_snapshot ?? assessment.max_score}`
                        : "Pending"}
                    </p>
                  </div>
                </div>

                {sub.feedback ? (
                  <p className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-indigo-950">
                    <strong>Instructor Feedback:</strong> {sub.feedback}
                  </p>
                ) : null}

                {sub.submission_text ? (
                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 whitespace-pre-line">
                    {sub.submission_text}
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
                      <Download className="h-3.5 w-3.5 text-brand" />
                      <span>
                        {sub.file_name || "Download attached deliverable"}
                        {sub.file_size_bytes ? ` (${formatBytes(sub.file_size_bytes)})` : ""}
                      </span>
                    </a>
                  </div>
                ) : null}

                {sub.grading_breakdown && sub.grading_breakdown.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {sub.grading_breakdown.map((b, i) => (
                      <span
                        key={b.question_id}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                          b.is_correct === true
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : b.is_correct === false
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-slate-200 bg-slate-50 text-slate-600"
                        }`}
                      >
                        {b.is_correct === true ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : b.is_correct === false ? (
                          <XCircle className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        Q{i + 1}: {b.awarded_points}/{b.max_points}
                      </span>
                    ))}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
