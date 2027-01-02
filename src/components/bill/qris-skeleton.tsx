import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";

/** Where the QRIS preview will appear, shown while the image is read and saved. */
export function QrisSkeleton({ label }: { label: string }) {
  return (
    <SkeletonGroup label={label} className="space-y-2">
      <div className="flex items-start gap-3">
        <Skeleton className="size-20 shrink-0 rounded-lg" />
        <div className="flex-1 space-y-2 pt-1">
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      </div>
      <p className="text-xs font-bold text-ink-soft">{label}</p>
    </SkeletonGroup>
  );
}
