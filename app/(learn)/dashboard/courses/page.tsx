import { PurchasedCourses } from "@/components/dashboard/purchased-courses";
import { Flash } from "@/components/feedback/flash";
import { requireUser } from "@/lib/auth/current-user";
import { getStudentDashboardOverview } from "@/lib/data/repository";

export const metadata = { title: "My Courses" };

export default async function MyCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ bundle_enrolled?: string }>;
}) {
  const [{ bundle_enrolled }, user] = await Promise.all([searchParams, requireUser()]);
  const overview = await getStudentDashboardOverview(user.id);

  return (
    <div className="space-y-6">
      <Flash
        message={
          bundle_enrolled
            ? "Bundled package activated! All included courses are unlocked below."
            : undefined
        }
      />
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand">My Courses</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Enrolled courses &amp; syllabus
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          View your purchased courses, check completion progress, and resume where you left off.
        </p>
      </div>

      <PurchasedCourses courses={overview.courses} progressSynced={overview.progressSynced} />
    </div>
  );
}
