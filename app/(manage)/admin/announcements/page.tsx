import { AnnouncementForm } from "@/components/admin/announcement-form";
import { AnnouncementList } from "@/components/admin/announcement-list";
import { listAllAnnouncements, listAllCourses } from "@/lib/data/repository";

export const metadata = { title: "Announcements · Admin" };

export default async function AdminAnnouncementsPage() {
  const [announcementsRes, courses] = await Promise.all([
    listAllAnnouncements(),
    listAllCourses(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Announcements &amp; Deadlines
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Post announcements, new content alerts, and assignment deadlines to student dashboards.
        </p>
      </div>

      {!announcementsRes.supported ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Database migration required:</strong> Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
            supabase/migrations/003_live_classes_notifications.sql
          </code>{" "}
          in your Supabase SQL Editor before publishing announcements.
        </div>
      ) : null}

      <AnnouncementForm courses={courses} />
      <AnnouncementList items={announcementsRes.items} />
    </div>
  );
}
