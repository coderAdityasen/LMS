import { LiveClassesView } from "@/components/dashboard/live-classes-view";
import { requireUser } from "@/lib/auth/current-user";
import { listStudentLiveClasses } from "@/lib/data/repository";

export const metadata = { title: "Live Classes" };

export default async function LiveClassesPage() {
  const user = await requireUser();
  const { items, supported } = await listStudentLiveClasses(user.id);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand">Live Classes</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Upcoming Zoom sessions &amp; recordings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          View class timings, Zoom session numbers, teacher details, and set reminders before class starts.
        </p>
      </div>

      <LiveClassesView classes={items} supported={supported} isAdmin={user.role === "admin"} />
    </div>
  );
}
