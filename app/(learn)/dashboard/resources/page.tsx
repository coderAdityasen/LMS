import { ResourceLibraryView } from "@/components/dashboard/resource-library-view";
import { requireUser } from "@/lib/auth/current-user";
import { listStudentResources } from "@/lib/data/repository";

export const metadata = { title: "Resource Library" };

export default async function ResourceLibraryPage() {
  const user = await requireUser();
  const { items, subjects, supported } = await listStudentResources(
    user.id,
    user.role === "admin",
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand">Resource Library</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Study notes, PDFs, e-books &amp; practice sheets
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Browse subject-wise downloadable study materials across your enrolled courses and open library.
        </p>
      </div>

      <ResourceLibraryView
        resources={items}
        subjects={subjects}
        supported={supported}
        isAdmin={user.role === "admin"}
      />
    </div>
  );
}
