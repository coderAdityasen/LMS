import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";

export default function MyCoursesLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-2 h-8 w-64" />
        <Skeleton className="mt-2 h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-52 rounded-2xl" />
      <div className="grid gap-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}
