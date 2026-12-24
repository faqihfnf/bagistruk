import { Money } from "@/components/ui/money";
import type { ParticipantView } from "@/lib/bill-view";

/** Every figure here is an integer and the rows add up exactly to the total shown. */
export function ParticipantBreakdown({ participant }: { participant: ParticipantView }) {
  return (
    <dl className="space-y-1.5 text-xs">
      {participant.lines.map((line) => (
        <div key={line.itemId} className="flex items-start justify-between gap-3">
          <dt className="min-w-0 text-ink-soft">
            {line.name}{" "}
            {line.sharedBy > 1 && (
              <span className="whitespace-nowrap rounded border border-ink bg-info px-1 font-mono text-[10px] font-bold text-ink">
                ÷{line.sharedBy}
              </span>
            )}
          </dt>
          <dd>
            <Money value={line.amount} className="font-bold" />
          </dd>
        </div>
      ))}

      {participant.feeShare > 0 && (
        <div className="flex justify-between gap-3 pt-1 text-ink-soft">
          <dt>Porsi ongkir dan biaya</dt>
          <dd>
            <Money value={participant.feeShare} sign="+" />
          </dd>
        </div>
      )}
      {participant.discountShare > 0 && (
        <div className="flex justify-between gap-3 text-ink-soft">
          <dt>Porsi diskon</dt>
          <dd>
            <Money value={participant.discountShare} sign="-" />
          </dd>
        </div>
      )}

      <div className="flex items-baseline justify-between gap-3 border-t-2 border-dashed border-ink/30 pt-2 text-sm">
        <dt className="font-extrabold">Total bagianmu</dt>
        <dd>
          <Money value={participant.finalTotal} className="font-extrabold" />
        </dd>
      </div>
    </dl>
  );
}
