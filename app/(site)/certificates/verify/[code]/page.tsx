import Link from "next/link";
import { Award, CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";
import { verifyCertificateByCode } from "@/lib/data/repository";
import { containerClass, formatDate } from "@/lib/utils";

export const metadata = {
  title: "Verify Certificate | Eminence Career Solution",
};

export default async function CertificateVerifyPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decoded = decodeURIComponent(code);
  const { certificate, supported } = await verifyCertificateByCode(decoded);

  return (
    <div className={`${containerClass} py-12 sm:py-16`}>
      <div className="mx-auto max-w-2xl">
        {certificate ? (
          <section className="rounded-3xl border-2 border-emerald-200 bg-white p-6 shadow-sm sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                Verified Authentic Credential
              </span>
              <span className="font-mono text-xs font-bold text-slate-600">
                {certificate.certificate_code}
              </span>
            </div>

            <div className="mt-6 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                {certificate.completion_meta.partner}
              </p>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {certificate.completion_meta.course_title}
              </h1>
              <p className="text-sm text-slate-600">
                Awarded to <strong className="text-slate-900">{certificate.completion_meta.student_name}</strong>
              </p>
            </div>

            <dl className="mt-8 grid gap-4 rounded-2xl bg-slate-50 p-5 text-xs sm:grid-cols-3">
              <div>
                <dt className="font-semibold text-slate-400">Issued On</dt>
                <dd className="mt-1 font-bold text-slate-900">
                  {formatDate(certificate.issued_at)}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-400">Instructor</dt>
                <dd className="mt-1 font-bold text-slate-900">
                  {certificate.completion_meta.instructor_name}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-400">Completion Verified</dt>
                <dd className="mt-1 flex items-center gap-1 font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    {certificate.completion_meta.lessons_completed}/
                    {certificate.completion_meta.total_lessons} lessons
                  </span>
                </dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
              <Link href="/courses" className="text-xs font-bold text-brand hover:text-brand-dark">
                Explore Marketplace Courses
              </Link>
              <Link
                href="/dashboard/certificates"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Award className="h-3.5 w-3.5 text-brand" />
                <span>My Certificates</span>
              </Link>
            </div>
          </section>
        ) : (
          <section className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs sm:p-12">
            <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
              {supported ? "Certificate record not found" : "Certificate verification offline"}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              {supported
                ? `We could not match credential code "${decoded}" to any issued certificate.`
                : "Certificates database tables have not been migrated yet."}
            </p>
            <div className="mt-6">
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-dark"
              >
                Return to Marketplace
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
