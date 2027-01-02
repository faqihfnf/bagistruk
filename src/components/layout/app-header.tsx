import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";
import { Brand, BrandMark } from "./brand";

/** Header for pages outside the dashboard shell; its content lines up with PageBody's wide column. */
export function AppHeader({ aside, homeHref = "/" }: { aside?: ReactNode; homeHref?: string }) {
  return (
    <header className="border-b-2 border-ink bg-canvas">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 md:px-6">
        {/* The whole brand block is the link, so the tap target reaches 44px. */}
        <Link href={homeHref} className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-md">
          <BrandMark className="size-9" />
          <span className="min-w-0">
            <Brand mark={false} className="block text-lg" />
            {/* Beside a header button the tagline would wrap on phones, so it shows from sm up there. */}
            <span className={cn("mt-0.5 text-[11px] font-medium text-ink-soft", aside ? "hidden sm:block" : "block")}>
              Patungan cepat, rincian jelas, bebas canggung
            </span>
          </span>
        </Link>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
    </header>
  );
}
