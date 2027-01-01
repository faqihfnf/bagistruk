"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";
import { DASHBOARD_NAV, isActiveNav } from "./nav-items";

/** Desktop tabs in the top bar. */
export function DashboardTopNav({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu dashboard" className={cn("items-center gap-1", className)}>
      {DASHBOARD_NAV.map((item) => {
        const active = isActiveNav(item, pathname);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-1.5 rounded-lg border-2 px-3 text-xs font-extrabold",
              active ? "border-ink bg-active text-ink shadow-hard-sm" : "border-transparent text-ink hover:border-ink hover:bg-muted"
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Pages where the tab bar would only take room from a task in progress. */
const FOCUSED_PATHS = new Set(["/dashboard/new"]);

/**
 * Mobile tab bar. It hides during the scan flow, where the screen belongs to the bill being made,
 * and when there is a single destination, since there is nothing to switch between.
 */
export function DashboardBottomNav({ className }: { className?: string }) {
  const pathname = usePathname();
  if (DASHBOARD_NAV.length < 2 || FOCUSED_PATHS.has(pathname)) return null;
  return (
    <nav
      aria-label="Menu dashboard"
      data-bottom-nav
      className={cn("sticky bottom-0 z-20 grid border-t-2 border-ink bg-canvas px-2 py-1.5", className)}
      style={{ gridTemplateColumns: `repeat(${DASHBOARD_NAV.length}, minmax(0, 1fr))` }}
    >
      {DASHBOARD_NAV.map((item) => {
        const active = isActiveNav(item, pathname);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg border-2 text-[11px] font-extrabold",
              active ? "border-ink bg-active text-ink" : "border-transparent text-ink-soft"
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            {item.shortLabel}
          </Link>
        );
      })}
    </nav>
  );
}
