import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";

/** Shared by every dashboard page while the server loads it: heading, summary tiles, a list. */
export function DashboardSkeleton() {
  return (
    <SkeletonGroup label="Memuat halaman..." className="space-y-5">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-3.5 w-full max-w-md" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Card as="div" key={index} className="space-y-2 p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-3 w-40" />
          </Card>
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Card as="div" key={index} className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <span className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </span>
              <Skeleton className="h-5 w-24" />
            </div>
            <Skeleton className="h-2.5 w-full rounded-full" />
          </Card>
        ))}
      </div>
    </SkeletonGroup>
  );
}
