import type { ReactNode } from "react";

/** The 440px phone column used by the scan flow and the public bill pages. */
export function MobileFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-110 flex-col bg-canvas md:border-x-2 md:border-ink">
      {children}
    </div>
  );
}
