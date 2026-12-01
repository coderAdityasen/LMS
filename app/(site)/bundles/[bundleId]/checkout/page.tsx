import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Layers } from "lucide-react";
import { Cover } from "@/components/courses/cover";
import { SubmitButton } from "@/components/ui/submit-button";
import { purchaseBundleAction } from "@/lib/actions/bundles";
import { requireUser } from "@/lib/auth/current-user";
import {
  getBundleByIdOrSlug,
  hasCompletedBundlePurchase,
} from "@/lib/data/repository";
import { containerClass, formatPrice } from "@/lib/utils";

export const metadata = { title: "Bundle Checkout" };

export default async function BundleCheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ bundleId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { bundleId } = await params;
  const { error } = await searchParams;
  const user = await requireUser();
  const { bundle } = await getBundleByIdOrSlug(bundleId, user.role === "admin");

  if (!bundle) redirect("/courses?tab=bundles");
  if (await hasCompletedBundlePurchase(user.id, bundle.id)) {
    redirect("/dashboard/courses");
  }

  return (
    <div className={`${containerClass} py-8`}>
      <p className="text-sm text-muted">
        <Link href={`/bundles/${bundle.slug}`} className="font-semibold text-brand">
          Back to bundle details
        </Link>
      </p>
      <h1 className="mt-2 text-3xl font-bold">Bundle Checkout</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="text-lg font-bold">Confirm package enrollment</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Completing enrollment automatically activates your student portal access across all {bundle.courses.length} included courses.
          </p>

          <dl className="mt-5 grid gap-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Account</dt>
              <dd className="font-semibold">{user.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Included Courses</dt>
              <dd className="font-semibold">{bundle.courses.length}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Access Scope</dt>
              <dd className="font-semibold text-right">
                {[
                  bundle.includes_live_classes && "Live Classes",
                  bundle.includes_recordings && "Recorded Lessons",
                  bundle.includes_resources && "Study Resources",
                ]
                  .filter(Boolean)
                  .join(", ") || "Course Curriculum"}
              </dd>
            </div>
          </dl>

          {error ? (
            <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
          ) : null}

          <form action={purchaseBundleAction} className="mt-6">
            <input type="hidden" name="bundle_id" value={bundle.id} />
            <SubmitButton className="w-full sm:w-auto" pendingLabel="Activating Bundle...">
              {bundle.price <= 0
                ? "Confirm Free Bundle Enrollment"
                : `Complete Bundle Enrollment · ${formatPrice(bundle.price)}`}
            </SubmitButton>
          </form>
        </section>

        <aside className="h-fit rounded-2xl border border-line bg-white p-5">
          <div className="aspect-[16/9] overflow-hidden rounded-xl">
            <Cover
              src={bundle.thumbnail_url ?? bundle.courses[0]?.thumbnail_url ?? null}
              alt=""
              category={bundle.courses[0]?.category ?? "General"}
            />
          </div>
          <p className="mt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-brand">
            <Layers className="h-3.5 w-3.5" />
            Bundled Package
          </p>
          <h2 className="mt-1 font-bold">{bundle.title}</h2>
          <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
            {bundle.courses.map((c) => (
              <li key={c.id} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{c.title}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
            <span>Total</span>
            <span className="text-lg font-bold">{formatPrice(bundle.price)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
