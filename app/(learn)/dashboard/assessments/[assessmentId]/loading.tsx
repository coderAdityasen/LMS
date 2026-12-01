import { Skeleton } from "@/components/ui/skeleton";

export default function AssessmentDetailLoading() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-52 rounded-2xl" />
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}
