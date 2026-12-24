import { formatRupiah } from "@/lib/money";
import { cn } from "./cn";

interface MoneyProps {
  value: number;
  className?: string;
  /** Prefix for deltas, e.g. "+" for fees or "-" for discounts. */
  sign?: "+" | "-";
}

/** Every Rupiah amount goes through here so figures stay monospaced and column-aligned. */
export function Money({ value, className, sign }: MoneyProps) {
  return (
    <span className={cn("font-mono tabular-nums", className)}>
      {sign}
      {formatRupiah(value)}
    </span>
  );
}
