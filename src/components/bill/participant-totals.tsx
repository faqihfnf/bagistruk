import { Card } from "@/components/ui/card";
import { Money } from "@/components/ui/money";
import type { DraftParticipant } from "@/lib/bill-draft";
import type { SplitSummaryResult } from "@/lib/split-calculator";

interface ParticipantTotalsProps {
  participants: DraftParticipant[];
  summary: SplitSummaryResult;
}

/** Each person's share so far, straight from the split calculator, so the host sees the whole bill at once. */
export function ParticipantTotals({ participants, summary }: ParticipantTotalsProps) {
  if (participants.length === 0) return null;
  const totals = new Map(summary.participants.map((result) => [result.participantId, result.finalTotal]));

  return (
    <Card className="p-3">
      <h2 className="text-xs font-extrabold uppercase">Bagian tiap orang</h2>
      <dl className="mt-2 space-y-1.5 text-sm">
        {participants.map((participant) => (
          <div key={participant.id} className="flex items-center justify-between gap-3">
            <dt className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-full border-2 border-ink"
                style={{ backgroundColor: participant.avatarColor }}
              />
              <span className="truncate font-bold">{participant.name}</span>
              {participant.isHost && <span className="shrink-0 text-xs text-ink-soft">yang bayar</span>}
            </dt>
            <dd>
              <Money value={totals.get(participant.id) ?? 0} className="font-bold" />
            </dd>
          </div>
        ))}
        {summary.unassignedItemsTotal > 0 && (
          <div className="flex items-center justify-between gap-3 text-ink-soft">
            <dt>Menu belum dipilih</dt>
            <dd>
              <Money value={summary.unassignedItemsTotal} />
            </dd>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-3 border-t-2 border-dashed border-ink/30 pt-2 font-extrabold">
          <dt>Total tagihan</dt>
          <dd>
            <Money value={summary.computedGrandTotal} />
          </dd>
        </div>
      </dl>
    </Card>
  );
}
