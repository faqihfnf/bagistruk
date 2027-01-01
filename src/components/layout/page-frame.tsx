import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";

/** Full-height page on the paper background, used by public bill pages outside the dashboard. */
export function PageFrame({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh flex-col bg-canvas">{children}</div>;
}

const BODY_WIDTH = {
  /** Two-column pages: the same 5xl column as the dashboard. */
  wide: "max-w-5xl",
  /** A single notice or form, which would read badly stretched across a laptop screen. */
  narrow: "max-w-xl",
  /** Long text such as the legal pages: about 70 characters per line. */
  reading: "max-w-2xl",
} as const;

export function PageBody({
  width = "wide",
  className,
  children,
}: {
  width?: keyof typeof BODY_WIDTH;
  className?: string;
  children: ReactNode;
}) {
  return (
    <main className={cn("mx-auto w-full flex-1 px-4 pb-10 pt-4 md:px-6 md:pt-6", BODY_WIDTH[width], className)}>
      {children}
    </main>
  );
}
