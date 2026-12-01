import { DashboardOverviewView } from "@/components/dashboard/dashboard-overview";
import { requireUser } from "@/lib/auth/current-user";
import { getStudentDashboardOverview } from "@/lib/data/repository";

export const metadata = { title: "Student Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const overview = await getStudentDashboardOverview(user.id);
  const firstName = user.full_name ? user.full_name.trim().split(/\s+/)[0] : null;

  return (
    <DashboardOverviewView
      overview={overview}
      firstName={firstName}
      isAdmin={user.role === "admin"}
    />
  );
}
