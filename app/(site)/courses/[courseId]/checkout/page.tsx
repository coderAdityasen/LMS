import Link from "next/link";
import { redirect } from "next/navigation";
import { purchaseCourse } from "@/lib/actions/purchases";
import { Cover } from "@/components/courses/cover";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireUser } from "@/lib/auth/current-user";
import { getCourse, hasCompletedPurchase } from "@/lib/data/repository";
import { containerClass, formatPrice } from "@/lib/utils";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { courseId } = await params;
  const { error } = await searchParams;
  const user = await requireUser();
  const course = await getCourse(courseId);
  if (!course || !course.is_published) redirect("/courses");
  if (await hasCompletedPurchase(user.id, courseId)) redirect(`/dashboard/courses/${courseId}`);

  return (
    <div className={`${containerClass} py-8`}>
      <p className="text-sm text-muted">
        <Link href={`/courses/${course.id}`} className="font-semibold text-brand-text">Back to course</Link>
      </p>
      <h1 className="mt-2 text-3xl font-bold text-ink">Checkout</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="rounded-2xl border border-line bg-elevated p-5">
          <h2 className="text-lg font-bold text-ink">Confirm enrollment</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Complete your enrollment to gain immediate lifetime access to all course readings and lesson handouts in your dashboard.
          </p>
          <dl className="mt-5 grid gap-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted">Account</dt><dd className="font-semibold text-ink">{user.email}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Access</dt><dd className="font-semibold text-ink">Lifetime in your library</dd></div>
          </dl>
          {error ? <p className="mt-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-sm text-red-800 dark:text-red-300">{error}</p> : null}
          <form action={purchaseCourse} className="mt-6">
            <input type="hidden" name="course_id" value={course.id} />
            <SubmitButton className="w-full sm:w-auto" pendingLabel="Confirming...">
              {course.price <= 0 ? "Enroll for free" : `Complete enrollment · ${formatPrice(course.price)}`}
            </SubmitButton>
          </form>
        </section>
        <aside className="h-fit rounded-2xl border border-line bg-elevated p-4">
          <div className="aspect-[16/9] overflow-hidden rounded-xl">
            <Cover src={course.thumbnail_url} alt="" category={course.metadata.category} />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-wide text-brand-text">{course.metadata.partner}</p>
          <h2 className="mt-1 font-bold text-ink">{course.title}</h2>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm text-ink">
            <span>Total</span>
            <span className="text-lg font-bold">{formatPrice(course.price)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
