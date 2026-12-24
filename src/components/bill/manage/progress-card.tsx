import { Card } from "@/components/ui/card";
import { Money } from "@/components/ui/money";
import type { BillView } from "@/lib/bill-view";

export function ProgressCard({ bill }: { bill: BillView }) {
  const { progress } = bill;
  const total = progress.collected + progress.outstanding;
  const percent = total > 0 ? Math.round((progress.collected / total) * 100) : 100;
  const unpaidCount = progress.totalCount - progress.paidCount - progress.pendingCount;

  return (
    <Card className="p-4">
      {bill.merchantName && <p className="text-xs font-bold text-ink-soft">{bill.merchantName}</p>}
      <h1 className="text-xl font-extrabold leading-tight tracking-[-0.02em]">{bill.title}</h1>

      <div className="mt-3 space-y-2 border-t-2 border-dashed border-ink/30 pt-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="text-xs font-bold text-ink-soft">Terkumpul</span>
          <span className="text-xs text-ink-soft">
            <Money value={progress.collected} className="text-lg font-extrabold text-ink" /> dari{" "}
            <Money value={total} className="font-bold" />
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Uang terkumpul"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-3 overflow-hidden rounded-full border-2 border-ink bg-muted"
        >
          <div className="h-full bg-paid" style={{ width: `${percent}%` }} />
        </div>
        <p className="text-xs text-ink-soft">
          {progress.paidCount} lunas, {progress.pendingCount} menunggu konfirmasi, {unpaidCount} belum bayar
        </p>
      </div>
    </Card>
  );
}
