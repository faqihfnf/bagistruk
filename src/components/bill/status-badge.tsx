import { cn } from "@/components/ui/cn";
import type { PaymentStatus } from "@/lib/bill-view";

const STATUS_STYLE: Record<PaymentStatus, { label: string; className: string }> = {
  PAID: { label: "LUNAS", className: "bg-paid" },
  PENDING: { label: "MENUNGGU", className: "bg-pending" },
  UNPAID: { label: "BELUM BAYAR", className: "bg-unpaid" },
};

const HOST_STYLE = { label: "YANG BAYAR", className: "bg-info" };

/** The badge text, for places that draw the badge without Tailwind (Open Graph images). */
export function statusBadgeLabel(status: PaymentStatus, host = false): string {
  return host ? HOST_STYLE.label : STATUS_STYLE[status].label;
}

/** `host` marks the payer's own share, which has no payment status worth showing. */
export function StatusBadge({ status, host = false, className }: { status: PaymentStatus; host?: boolean; className?: string }) {
  const { label, className: tone } = host ? HOST_STYLE : STATUS_STYLE[status];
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
