import { cn } from "@/components/ui/cn";

/** Wordmark: "BagiStruk." with the CTA-colored dot. */
export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("font-extrabold leading-none tracking-[-0.02em]", className)}>
      BagiStruk<span className="text-cta">.</span>
    </span>
  );
}
