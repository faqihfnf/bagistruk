import Link from "next/link";
import type { ReactNode } from "react";

export function AppHeader({ aside }: { aside?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3 border-b-2 border-ink bg-canvas px-4 py-3">
      <div>
        <Link href="/" className="text-lg font-extrabold leading-none tracking-[-0.02em]">
          BagiStruk<span className="text-cta">.</span>
        </Link>
        <p className="mt-0.5 text-[11px] font-medium text-ink-soft">
          Patungan cepat, rincian jelas, bebas canggung
        </p>
      </div>
      {aside}
    </header>
  );
}
