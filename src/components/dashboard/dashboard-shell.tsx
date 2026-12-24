import { Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/layout/brand";
import { buttonClasses } from "@/components/ui/button";
import { initials, shortName } from "@/lib/initials";
import type { SessionUser } from "@/server/auth/session";
import { DashboardBottomNav, DashboardTopNav } from "./dashboard-nav";

/**
 * Full-width app shell for /dashboard/*: top bar everywhere, tabs on desktop, tab bar on mobile.
 * Signing out lives on the settings page, as in most apps, which keeps the mobile bar to two items.
 */
export function DashboardShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="sticky top-0 z-20 border-b-2 border-ink bg-canvas">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 md:px-5">
          <div className="flex min-w-0 items-center gap-6">
            <Link href="/dashboard" className="flex min-h-11 items-center rounded-md">
              <Brand className="text-lg md:text-xl" />
            </Link>
            <DashboardTopNav className="hidden md:flex" />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link href="/dashboard/new" className={buttonClasses({ size: "sm", variant: "primary" })}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={3} />
              Scan struk
            </Link>
            <Link
              href="/dashboard/settings"
              className="hidden min-h-11 items-center gap-1.5 rounded-lg border-2 border-ink bg-muted px-2.5 text-xs font-extrabold md:flex"
              title={`${user.email}: buka pengaturan akun`}
            >
              <span
                aria-hidden="true"
                className="flex size-6 items-center justify-center rounded-full border border-ink bg-pending text-[10px]"
              >
                {initials(user.name, user.email)}
              </span>
              <span className="max-w-32 truncate">{shortName(user.name, user.email)}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-4 md:px-6 md:py-6">{children}</main>

      <DashboardBottomNav className="md:hidden" />
    </div>
  );
}
