import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";

/** One person's row: avatar, name, status badge and amount. */
function ParticipantRowSkeleton() {
  return (
    <Card as="div" className="flex items-center justify-between gap-3 p-3">
      <span className="flex items-center gap-2.5">
        <Skeleton className="size-8 rounded-lg" />
        <span className="space-y-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3 w-16" />
        </span>
      </span>
      <Skeleton className="h-4 w-20" />
    </Card>
  );
}

function ParticipantListSkeleton({ rows }: { rows: number }) {
  return (
    <div className="space-y-2.5">
      <Skeleton className="h-3 w-40" />
      {Array.from({ length: rows }, (_, index) => (
        <ParticipantRowSkeleton key={index} />
      ))}
    </div>
  );
}

/** The friend's page while the bill loads; same two columns as the loaded page on desktop. */
export function PublicBillSkeleton() {
  return (
    <SkeletonGroup
      label="Memuat tagihan..."
      className="space-y-4 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0"
    >
      <Card as="div" className="space-y-3 p-4">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-6 w-3/4" />
        <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-ink/30 pt-3">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-5 w-28" />
        </div>
        <Skeleton className="h-3 w-36" />
      </Card>
      <ParticipantListSkeleton rows={4} />
    </SkeletonGroup>
  );
}

/** The host's manage page while it loads: progress and sharing, then the payment list. */
export function ManageBillSkeleton() {
  return (
    <SkeletonGroup
      label="Memuat data tagihan..."
      className="space-y-4 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0"
    >
      <div className="space-y-4">
        <Card as="div" className="space-y-3 p-4">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-6 w-3/4" />
          <div className="space-y-2 border-t-2 border-dashed border-ink/30 pt-3">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-32" />
            </div>
            <Skeleton className="h-3 w-full rounded-full" />
            <Skeleton className="h-3 w-48" />
          </div>
        </Card>
        <Card as="div" className="space-y-3 p-4">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-12 w-full rounded-lg" />
          <div className="grid grid-cols-2 gap-2">
            <Skeleton className="h-11 rounded-xl" />
            <Skeleton className="h-11 rounded-xl" />
          </div>
        </Card>
      </div>
      <ParticipantListSkeleton rows={3} />
    </SkeletonGroup>
  );
}

/** Step 1 before the browser-only scan flow mounts: the title field and the upload panel. */
export function UploadStepSkeleton() {
  return (
    <SkeletonGroup label="Menyiapkan halaman..." className="grid gap-5 lg:grid-cols-2 lg:gap-x-8">
      <div className="space-y-5">
        <div className="space-y-2">
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
      </div>
      <Card as="div" className="space-y-3 p-4">
        <Skeleton className="h-40 w-full rounded-lg" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-3 w-1/2" />
      </Card>
    </SkeletonGroup>
  );
}
