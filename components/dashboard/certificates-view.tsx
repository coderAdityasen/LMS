"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Award,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Lock,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import { SubmitButton } from "@/components/ui/submit-button";
import { claimCertificateAction } from "@/lib/actions/certificates";
import type {
  AchievementItem,
  CertificateItem,
  CourseCertificateProgress,
} from "@/lib/types";
import { formatDate } from "@/lib/utils";

function ClaimButtonForm({ courseId }: { courseId: string }) {
  const [state, action] = useActionState(claimCertificateAction, {});

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Certificate issued.");
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  return (
    <form action={action}>
      <input type="hidden" name="course_id" value={courseId} />
      <SubmitButton size="sm" pendingLabel="Issuing...">
        <Award className="h-3.5 w-3.5" />
        <span>Claim Certificate</span>
      </SubmitButton>
    </form>
  );
}

export function CertificatesAchievementsView({
  courses,
  certificates,
  achievements,
  supported,
  isAdmin,
}: {
  courses: CourseCertificateProgress[];
  certificates: CertificateItem[];
  achievements: AchievementItem[];
  supported: boolean;
  isAdmin: boolean;
}) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const unlockedCount = achievements.filter((a) => a.earned).length;
  const readyToClaimCount = courses.filter((c) => c.is_eligible && !c.certificate).length;

  async function copyVerifyLink(code: string) {
    const url = `${window.location.origin}/certificates/verify/${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(code);
      toast.success("Verification link copied.");
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      toast.error("Copy failed. Open the verification link directly.");
    }
  }

  return (
    <div className="space-y-8">
      {!supported && isAdmin ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Phase 5 migration pending:</strong> Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono break-all">
            supabase/migrations/006_certificates_marketplace.sql
          </code>{" "}
          in Supabase SQL Editor to enable downloadable certificates, verification links, achievements, and bundled marketplace orders.
        </div>
      ) : null}

      {/* Top Metrics */}
      <section className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Certificates Issued
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600">
              <Award className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {certificates.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Downloadable &amp; publicly verifiable</p>
        </article>

        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Ready to Claim
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {readyToClaimCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Courses meeting all requirements</p>
        </article>

        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Learning Milestones
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-purple-200 bg-brand-soft text-brand">
              <Trophy className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {unlockedCount} / {achievements.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Achievements unlocked</p>
        </article>
      </section>

      {/* Earned Certificates */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-brand" />
            <span>Your Earned Certificates</span>
          </h2>
        </div>

        {certificates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-xs">
            <Award className="mx-auto h-9 w-9 text-slate-300" />
            <h3 className="mt-3 text-base font-bold text-slate-900">No certificates claimed yet</h3>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              Finish 100% of a course&apos;s readings and pass its published assessments below to claim your official completion PDF.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {certificates.map((cert) => (
              <article
                key={cert.id}
                className="flex flex-col justify-between rounded-2xl border-2 border-purple-200/80 bg-gradient-to-br from-white via-white to-brand-soft/40 p-6 shadow-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified Credential
                    </span>
                    <span className="font-mono text-xs font-bold text-brand">
                      {cert.certificate_code}
                    </span>
                  </div>

                  <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {cert.completion_meta.partner}
                  </p>
                  <h3 className="mt-1 text-lg font-extrabold text-slate-900">
                    {cert.completion_meta.course_title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Awarded to <strong>{cert.completion_meta.student_name}</strong> on{" "}
                    {formatDate(cert.issued_at)}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-purple-100 pt-4">
                  <a
                    href={`/api/certificates/${cert.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-dark"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PDF</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => copyVerifyLink(cert.certificate_code)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copiedCode === cert.certificate_code ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-slate-400" />
                    )}
                    <span>{copiedCode === cert.certificate_code ? "Copied" : "Copy Link"}</span>
                  </button>

                  <Link
                    href={`/certificates/verify/${encodeURIComponent(cert.certificate_code)}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                    <span>Verify</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Completion Eligibility Tracker */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <ClipboardCheck className="h-5 w-5 text-brand" />
          <span>Course Certificate Requirements</span>
        </h2>

        {courses.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
            Enroll in a course from the{" "}
            <Link href="/courses" className="font-semibold text-brand hover:underline">
              Marketplace
            </Link>{" "}
            to start tracking certificate eligibility.
          </p>
        ) : (
          <div className="space-y-3">
            {courses.map((course) => {
              const lessonPct = course.total_lessons
                ? Math.round((course.completed_lessons / course.total_lessons) * 100)
                : 0;

              return (
                <article
                  key={course.course_id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-brand">
                        {course.partner}
                      </span>
                      {course.certificate ? (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          Claimed
                        </span>
                      ) : course.is_eligible ? (
                        <span className="rounded-full border border-purple-200 bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold text-brand">
                          Eligible now
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          <Lock className="h-3 w-3" />
                          In progress
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900">{course.course_title}</h3>

                    <div className="max-w-md space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                        <span>
                          Lessons: <strong>{course.completed_lessons}/{course.total_lessons}</strong> ({lessonPct}%)
                        </span>
                        {course.total_assessments > 0 ? (
                          <span>
                            Assessments passed:{" "}
                            <strong>
                              {course.passed_assessments}/{course.total_assessments}
                            </strong>
                          </span>
                        ) : null}
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${
                            course.is_eligible ? "bg-emerald-500" : "bg-brand"
                          }`}
                          style={{ width: `${lessonPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {course.certificate ? (
                      <a
                        href={`/api/certificates/${course.certificate.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5 text-brand" />
                        <span>Download PDF</span>
                      </a>
                    ) : course.is_eligible ? (
                      <ClaimButtonForm courseId={course.course_id} />
                    ) : (
                      <Link
                        href={`/dashboard/courses/${course.course_id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <span>Continue Course</span>
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Learning Milestones */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Sparkles className="h-5 w-5 text-amber-500" />
          <span>Learning Achievements &amp; Badges</span>
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((badge) => (
            <article
              key={badge.badge_key}
              className={`rounded-2xl border p-5 shadow-xs transition ${
                badge.earned
                  ? "border-amber-200 bg-gradient-to-br from-amber-50/60 via-white to-white"
                  : "border-slate-200/80 bg-white opacity-80"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`grid h-10 w-10 place-items-center rounded-xl border ${
                    badge.earned
                      ? "border-amber-300 bg-amber-100 text-amber-700"
                      : "border-slate-200 bg-slate-100 text-slate-400"
                  }`}
                >
                  <Trophy className="h-5 w-5" />
                </span>

                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    badge.earned
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {badge.earned ? "Earned" : badge.progress_label}
                </span>
              </div>

              <h3 className="mt-3 text-sm font-bold text-slate-900">{badge.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{badge.description}</p>
              {badge.earned_at ? (
                <p className="mt-2 text-[11px] font-medium text-slate-400">
                  Unlocked {formatDate(badge.earned_at)}
                </p>
              ) : null}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
