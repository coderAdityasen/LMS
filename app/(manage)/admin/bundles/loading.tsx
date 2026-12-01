import { Skeleton } from "@/components/ui/skeleton";

export default function AdminBundlesLoading() {
  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200/80 pb-6 space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-96 rounded-2xl" />
      <div className="space-y-3">
        <Skeleton className="h-28 rounded-2xl" />
      </div>
    </div>
  );
}
