import { BundleForm } from "@/components/admin/bundle-form";
import { BundleList } from "@/components/admin/bundle-list";
import { listAllBundles, listAllCourses } from "@/lib/data/repository";

export const metadata = { title: "Bundled Packages · Admin" };

export default async function AdminBundlesPage() {
  const [courses, bundlesRes] = await Promise.all([listAllCourses(), listAllBundles()]);

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200/80 pb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
          Marketplace Hub
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Bundled Packages
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Package multiple courses together with live classes, recordings, and study materials to grant instant multi-course enrollments.
        </p>
      </div>

      {!bundlesRes.supported ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <strong>Database setup required:</strong> Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
            supabase/migrations/006_certificates_marketplace.sql
          </code>{" "}
          in Supabase SQL Editor to enable bundled packages and marketplace checkout.
        </div>
      ) : null}

      <BundleForm
        courses={courses.map((c) => ({ id: c.id, title: c.title, price: c.price }))}
      />

      <BundleList items={bundlesRes.items} />
    </div>
  );
}
