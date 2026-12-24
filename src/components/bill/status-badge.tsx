import { cn } from "@/components/ui/cn";
import type { PaymentStatus } from "@/lib/bill-view";

const STATUS_STYLE: Record<PaymentStatus, { label: string; className: string }> = {
  PAID: { label: "LUNAS", className: "bg-paid" },
  PENDING: { label: "MENUNGGU", className: "bg-pending" },
  UNPAID: { label: "BELUM BAYAR", className: "bg-unpaid" },
};

export function StatusBadge({ status, className }: { status: PaymentStatus; className?: string }) {
  const { label, className: tone } = STATUS_STYLE[status];
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap rounded border border-ink px-1.5 py-0.5 text-[10px] font-extrabold leading-none",
        tone,
        className
      )}
    >
      {label}
    </span>
  );
}
