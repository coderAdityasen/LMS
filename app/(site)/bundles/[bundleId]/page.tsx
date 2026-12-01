import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FolderOpen,
  Layers,
  PlayCircle,
  Video,
} from "lucide-react";
import { Cover } from "@/components/courses/cover";
import { getCurrentUser } from "@/lib/auth/current-user";
import {
  getBundleByIdOrSlug,
  hasCompletedBundlePurchase,
} from "@/lib/data/repository";
import { buttonClass } from "@/lib/ui";
import { containerClass, formatPrice } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ bundleId: string }>;
}) {
  const { bundleId } = await params;
  const { bundle } = await getBundleByIdOrSlug(bundleId);
  return {
    title: bundle ? `${bundle.title} | Bundled Package` : "Bundle",
  };
}

export default async function BundleDetailPage({
  params,
}: {
  params: Promise<{ bundleId: string }>;
}) {
  const { bundleId } = await params;
  const user = await getCurrentUser();
  const { bundle } = await getBundleByIdOrSlug(bundleId, user?.role === "admin");
  if (!bundle) notFound();

  const alreadyPurchased = user
    ? await hasCompletedBundlePurchase(user.id, bundle.id)
    : false;
  const savings =
    bundle.compare_at_price && bundle.compare_at_price > bundle.price
      ? bundle.compare_at_price - bundle.price
      : 0;

  return (
    <div className="bg-slate-50/50 pb-16 pt-8">
      <div className={containerClass}>
        <p className="text-sm text-slate-500">
          <Link href="/courses?tab=bundles" className="inline-flex items-center gap-1.5 font-semibold text-brand hover:text-brand-dark">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Marketplace</span>
          </Link>
        </p>

        <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Main Column */}
          <div className="min-w-0 space-y-8">
            <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand">
                  <Layers className="h-3.5 w-3.5" />
                  Bundled Package · {bundle.courses.length} Courses
                </span>
                {savings > 0 ? (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    Save {formatPrice(savings)}
                  </span>
                ) : null}
              </div>

              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                {bundle.title}
              </h1>
              {bundle.description ? (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base">
                  {bundle.description}
                </p>
              ) : null}

              {/* Access Scope Pills */}
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div
                  className={`rounded-2xl border p-4 text-xs ${
                    bundle.includes_live_classes
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                      : "border-slate-200 bg-slate-50 text-slate-500"
                  }`}
                >
                  <Video className="h-4 w-4 text-brand" />
                  <p className="mt-2 font-bold">Live Classes</p>
                  <p className="mt-0.5">
                    {bundle.includes_live_classes ? "Included Zoom sessions" : "Self-study tier"}
                  </p>
                </div>

                <div
                  className={`rounded-2xl border p-4 text-xs ${
                    bundle.includes_recordings
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                      : "border-slate-200 bg-slate-50 text-slate-500"
                  }`}
                >
                  <PlayCircle className="h-4 w-4 text-brand" />
                  <p className="mt-2 font-bold">Recorded Content</p>
                  <p className="mt-0.5">
                    {bundle.includes_recordings ? "Full lessons & replays" : "Not included"}
                  </p>
                </div>

                <div
                  className={`rounded-2xl border p-4 text-xs ${
                    bundle.includes_resources
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                      : "border-slate-200 bg-slate-50 text-slate-500"
                  }`}
                >
                  <FolderOpen className="h-4 w-4 text-brand" />
                  <p className="mt-2 font-bold">Study Resources</p>
                  <p className="mt-0.5">
                    {bundle.includes_resources ? "Notes, PDFs & practice sheets" : "Course readings only"}
                  </p>
                </div>
              </div>
            </section>

            {/* Included Courses */}
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <BookOpen className="h-5 w-5 text-brand" />
                <span>Courses Unlocked with This Bundle ({bundle.courses.length})</span>
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                {bundle.courses.map((course) => (
                  <Link
                    key={course.id}
                    href={`/courses/${course.id}`}
                    className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition hover:border-brand/50"
                  >
                    <div className="aspect-[16/9] overflow-hidden bg-slate-100">
                      <Cover
                        src={course.thumbnail_url}
                        alt={course.title}
                        category={course.category}
                      />
                    </div>
                    <div className="p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
                        {course.partner} · {course.level}
                      </p>
                      <h3 className="mt-1 text-sm font-bold text-slate-900 group-hover:text-brand">
                        {course.title}
                      </h3>
                      <p className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>{course.duration_label}</span>
                        <span className="font-semibold text-slate-700">
                          Value {formatPrice(course.price)}
                        </span>
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* Sticky Checkout Sidebar */}
          <aside className="h-fit rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:sticky lg:top-24">
            <div className="aspect-[16/9] overflow-hidden rounded-2xl bg-slate-100">
              <Cover
                src={bundle.thumbnail_url ?? bundle.courses[0]?.thumbnail_url ?? null}
                alt={bundle.title}
                category={bundle.courses[0]?.category ?? "General"}
              />
            </div>

            <div className="mt-5 flex items-baseline gap-2.5">
              <span className="text-3xl font-extrabold text-slate-900">
                {formatPrice(bundle.price)}
              </span>
              {bundle.compare_at_price && bundle.compare_at_price > bundle.price ? (
                <span className="text-sm text-slate-400 line-through">
                  {formatPrice(bundle.compare_at_price)}
                </span>
              ) : null}
            </div>

            <ul className="mt-4 space-y-2 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Unlocks all {bundle.courses.length} bundled certification courses</span>
              </li>
              {bundle.includes_live_classes ? (
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Full live Zoom class schedule &amp; reminders</span>
                </li>
              ) : null}
              {bundle.includes_resources ? (
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Course notes, practice sheets &amp; e-books</span>
                </li>
              ) : null}
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Verifiable completion certificates per course</span>
              </li>
            </ul>

            <div className="mt-6">
              {alreadyPurchased ? (
                <Link
                  href="/dashboard/courses"
                  className={buttonClass("secondary", "lg", "w-full")}
                >
                  Open My Courses
                </Link>
              ) : (
                <Link
                  href={`/bundles/${encodeURIComponent(bundle.slug)}/checkout`}
                  className={buttonClass("primary", "lg", "w-full")}
                >
                  {bundle.price <= 0 ? "Enroll in Free Bundle" : `Enroll in Bundle · ${formatPrice(bundle.price)}`}
                </Link>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
