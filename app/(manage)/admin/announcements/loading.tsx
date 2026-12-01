import { Skeleton } from "@/components/ui/skeleton";

export default function AdminAnnouncementsLoading() {
  return (
    <div className="space-y-8">
      <div>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-2 h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-80 rounded-2xl" />
      <Skeleton className="h-44 rounded-2xl" />
    </div>
  );
}
