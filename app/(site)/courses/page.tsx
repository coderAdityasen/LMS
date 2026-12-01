import { Catalog } from "@/components/courses/catalog";
import {
  listMarketplaceResources,
  listPublishedBundles,
  listPublishedCourses,
} from "@/lib/data/repository";
import { containerClass } from "@/lib/utils";

export const metadata = {
  title: "Marketplace | Eminence Career Solution",
  description:
    "Explore certification courses, complete bundled packages, and downloadable study resources.",
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; price?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const [courses, bundlesRes, resourcesRes] = await Promise.all([
    listPublishedCourses(),
    listPublishedBundles(),
    listMarketplaceResources(),
  ]);

  return (
    <div className="bg-white min-h-screen pb-20 pt-6">
      <div className={containerClass}>
        <Catalog
          courses={courses}
          bundles={bundlesRes.items}
          resources={resourcesRes.items}
          initialQuery={params.q ?? ""}
          initialCategory={params.category ?? ""}
          initialPrice={params.price ?? "all"}
          initialTab={params.tab ?? "all"}
        />
      </div>
    </div>
  );
}
