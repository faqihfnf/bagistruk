import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./brand";

export function AppHeader({ aside, homeHref = "/" }: { aside?: ReactNode; homeHref?: string }) {
  return (
    <header className="flex items-center justify-between gap-3 border-b-2 border-ink bg-canvas px-4 py-3">
      {/* The whole brand block is the link, so the tap target reaches 44px. */}
      <Link href={homeHref} className="block min-h-11 rounded-md">
        <Brand className="block text-lg" />
        <span className="mt-0.5 block text-[11px] font-medium text-ink-soft">
          Patungan cepat, rincian jelas, bebas canggung
        </span>
      </Link>
      {aside}
    </header>
  );
}
