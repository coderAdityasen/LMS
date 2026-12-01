import { CertificatesAchievementsView } from "@/components/dashboard/certificates-view";
import { requireUser } from "@/lib/auth/current-user";
import { getStudentCertificatesAndAchievements } from "@/lib/data/repository";

export const metadata = { title: "Certificates & Achievements" };

export default async function CertificatesPage() {
  const user = await requireUser();
  const data = await getStudentCertificatesAndAchievements(user.id);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand">
          Credentials &amp; Milestones
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Certificates &amp; Achievements
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Track completion requirements across your enrolled courses, claim downloadable certificates, and showcase earned badges.
        </p>
      </div>

      <CertificatesAchievementsView
        courses={data.courses}
        certificates={data.certificates}
        achievements={data.achievements}
        supported={data.supported}
        isAdmin={user.role === "admin"}
      />
    </div>
  );
}
