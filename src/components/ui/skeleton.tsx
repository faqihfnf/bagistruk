import type { ReactNode } from "react";
import { cn } from "./cn";

/** A grey block standing in for content that is still loading. Size it with className. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("block animate-pulse rounded-md bg-ink/10 motion-reduce:animate-none", className)} />
  );
}

/** Groups skeleton blocks and tells screen readers what is loading, since the blocks are hidden. */
export function SkeletonGroup({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
