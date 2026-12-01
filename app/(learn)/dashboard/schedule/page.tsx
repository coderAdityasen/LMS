import { ScheduleNotificationsView } from "@/components/dashboard/schedule-notifications-view";
import { requireUser } from "@/lib/auth/current-user";
import { getStudentSchedule } from "@/lib/data/repository";

export const metadata = { title: "Schedule & Notifications" };

export default async function SchedulePage() {
  const user = await requireUser();
  const schedule = await getStudentSchedule(user.id);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand">
          Schedule &amp; Notifications
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Class calendar, deadlines &amp; alerts
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Stay on top of upcoming Zoom classes, assignment deadlines, new content alerts, and announcements.
        </p>
      </div>

      <ScheduleNotificationsView
        events={schedule.events}
        notifications={schedule.notifications}
        unreadCount={schedule.unreadCount}
        supported={schedule.supported}
        isAdmin={user.role === "admin"}
      />
    </div>
  );
}
