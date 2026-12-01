import { LearnerShell } from "@/components/layout/learner-shell";
import { requireUser } from "@/lib/auth/current-user";
import { getUnreadNotificationCount } from "@/lib/data/repository";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const unreadNotifications = await getUnreadNotificationCount(user.id);

  return (
    <LearnerShell user={user} unreadNotifications={unreadNotifications}>
      {children}
    </LearnerShell>
  );
}
