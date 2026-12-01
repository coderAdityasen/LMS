import { ResourceForm } from "@/components/admin/resource-form";
import { ResourceList } from "@/components/admin/resource-list";
import { listAllCourses, listAllResources } from "@/lib/data/repository";

export const metadata = { title: "Resource Library · Admin" };

export default async function AdminResourcesPage() {
  const [resourcesRes, courses] = await Promise.all([listAllResources(), listAllCourses()]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Resource Library
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Upload and organize subject-wise notes, PDFs, e-books, and practice sheets.
        </p>
      </div>

      {!resourcesRes.supported ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Database migration required:</strong> Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
            supabase/migrations/004_resource_library.sql
          </code>{" "}
          in your Supabase SQL Editor before uploading study resources.
        </div>
      ) : null}

      <ResourceForm courses={courses} />
      <ResourceList items={resourcesRes.items} />
    </div>
  );
}
