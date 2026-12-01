import { LiveClassForm } from "@/components/admin/live-class-form";
import { LiveClassList } from "@/components/admin/live-class-list";
import { listAllCourses, listAllLiveClasses } from "@/lib/data/repository";

export const metadata = { title: "Live Classes · Admin" };

export default async function AdminLiveClassesPage() {
  const [classesRes, courses] = await Promise.all([listAllLiveClasses(), listAllCourses()]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Live Zoom Classes
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Schedule live classes, attach Zoom links and session numbers, and send student reminders.
        </p>
      </div>

      {!classesRes.supported ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Database migration required:</strong> Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
            supabase/migrations/003_live_classes_notifications.sql
          </code>{" "}
          in your Supabase SQL Editor before scheduling live classes.
        </div>
      ) : null}

      <LiveClassForm courses={courses} />
      <LiveClassList classes={classesRes.items} />
    </div>
  );
}
