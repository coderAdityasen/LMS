import { Skeleton } from "@/components/ui/skeleton";

export default function AdminAssessmentDetailLoading() {
  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200/80 pb-6 space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-4 w-64" />
      </div>
      <Skeleton className="h-80 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}
