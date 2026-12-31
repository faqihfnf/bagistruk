import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./brand";

/** Header for pages outside the dashboard shell; its content lines up with PageBody's wide column. */
export function AppHeader({ aside, homeHref = "/" }: { aside?: ReactNode; homeHref?: string }) {
  return (
    <header className="border-b-2 border-ink bg-canvas">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 md:px-6">
        {/* The whole brand block is the link, so the tap target reaches 44px. */}
        <Link href={homeHref} className="block min-h-11 rounded-md">
          <Brand className="block text-lg" />
          <span className="mt-0.5 block text-[11px] font-medium text-ink-soft">
            Patungan cepat, rincian jelas, bebas canggung
          </span>
        </Link>
        {aside}
      </div>
    </header>
  );
}
