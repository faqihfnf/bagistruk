import { cn } from "@/components/ui/cn";

/**
 * The app mark from src/app/icon.svg: an orange tile with a hard shadow and a "B" shaped like a
 * folded receipt. Decorative, because the wordmark next to it already names the app.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 58 58" className={cn("shrink-0", className)}>
      {/* The outline and shadow follow the ink color so the tile keeps its edge in dark mode. */}
      <rect x="6" y="6" width="52" height="52" rx="12" className="fill-ink" />
      <rect x="2" y="2" width="52" height="52" rx="12" fill="#FF6B35" strokeWidth="4" className="stroke-ink" />
      <path
        d="M17 15h14c6 0 10 3 10 8 0 3-2 5-4 6 3 1 5 4 5 7 0 6-4 9-11 9H17z"
        fill="#FFFDF5"
        stroke="#171717"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <circle cx="45" cy="43" r="4" fill="#171717" />
    </svg>
  );
}

/**
 * Logo: the mark plus the "BagiStruk." wordmark with the CTA-colored dot. The mark scales with the
 * font size (1.5em). Pass `mark={false}` where the name sits inside a sentence.
 */
export function Brand({ className, mark = true }: { className?: string; mark?: boolean }) {
  const wordmark = (
    <>
      BagiStruk<span className="text-cta">.</span>
    </>
  );
  if (!mark) {
    return <span className={cn("font-extrabold leading-none tracking-[-0.02em]", className)}>{wordmark}</span>;
  }
  return (
    <span className={cn("inline-flex items-center gap-2 font-extrabold leading-none tracking-[-0.02em]", className)}>
      <BrandMark className="size-[1.5em]" />
      <span>{wordmark}</span>
    </span>
  );
}
