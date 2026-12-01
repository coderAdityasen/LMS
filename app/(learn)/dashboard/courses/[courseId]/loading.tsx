import { Skeleton } from "@/components/ui/skeleton";

export default function CourseHomeLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-48" />
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-72" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-10 w-44 rounded-md" />
        </div>
      </div>
      <div className="space-y-4">
        {Array.from({ length: 2 }).map((_, mIdx) => (
          <div key={mIdx} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <Skeleton className="h-4 w-52" />
            </div>
            <div className="divide-y divide-slate-100">
              {Array.from({ length: 3 }).map((_, lIdx) => (
                <div key={lIdx} className="flex items-start gap-3 px-5 py-3.5">
                  <Skeleton className="mt-0.5 h-4 w-4 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-60" />
                    <Skeleton className="h-3 w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
