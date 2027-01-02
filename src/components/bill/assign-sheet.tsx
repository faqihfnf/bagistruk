"use client";

import { Avatar } from "@/components/ui/avatar";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/ui/money";
import type { DraftItem, DraftParticipant } from "@/lib/bill-draft";

interface AssignSheetProps {
  /** The menu being assigned; the sheet is open while this is set. */
  item: DraftItem | null;
  participants: DraftParticipant[];
  selectedIds: string[];
  onChange: (participantIds: string[]) => void;
  onClose: () => void;
}

const rowClasses =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border-2 border-ink bg-surface px-3 py-1.5 has-[:checked]:bg-info-soft has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink";

const checkboxClasses = "size-5 shrink-0 accent-ink";

/**
 * Item-first assignment: tap a menu, tick everyone who ate it. Each tick is applied
 * straight away, so the totals behind the sheet are already right when it closes.
 */
export function AssignSheet({ item, participants, selectedIds, onChange, onClose }: AssignSheetProps) {
  const selected = new Set(selectedIds);
  const chosen = participants.filter((p) => selected.has(p.id));
  const everyone = participants.length > 0 && chosen.length === participants.length;

  const toggle = (id: string) =>
    onChange(selected.has(id) ? selectedIds.filter((other) => other !== id) : [...selectedIds, id]);

  return (
    <BottomSheet open={item !== null} onClose={onClose} title="Siapa yang pesan?" width="narrow">
      {item && (
        <div className="space-y-3">
          <p className="flex items-baseline justify-between gap-3">
            <span className="text-sm font-extrabold">
              {item.name}
              {item.qty > 1 && <span className="font-mono text-xs text-ink-soft tabular-nums"> ×{item.qty}</span>}
            </span>
            <Money value={item.lineTotal} className="shrink-0 text-sm font-extrabold" />
          </p>

          <fieldset className="space-y-1.5">
            <legend className="sr-only">Peserta yang memesan {item.name}</legend>
            <label className={rowClasses}>
              <input
                type="checkbox"
                className={checkboxClasses}
                checked={everyone}
                ref={(input) => {
                  if (input) input.indeterminate = chosen.length > 0 && !everyone;
                }}
                onChange={() => onChange(everyone ? [] : participants.map((p) => p.id))}
              />
              <span className="text-sm font-extrabold">Semua orang</span>
              <span className="ml-auto font-mono text-xs text-ink-soft tabular-nums">{participants.length} orang</span>
            </label>
            <ul className="space-y-1.5">
              {participants.map((p) => (
                <li key={p.id}>
                  <label className={rowClasses}>
                    <input
                      type="checkbox"
                      className={checkboxClasses}
                      checked={selected.has(p.id)}
                      onChange={() => toggle(p.id)}
                    />
                    <Avatar name={p.name} color={p.avatarColor} />
                    <span className="min-w-0 truncate text-sm font-bold">{p.name}</span>
                    {p.isHost && <span className="ml-auto shrink-0 text-xs text-ink-soft">kamu</span>}
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>

          <p role="status" className="text-xs font-bold text-ink-soft">
            {chosen.length === 0
              ? "Belum ada yang dipilih. Menu ini belum ikut terbagi."
              : chosen.length === 1
                ? `Seluruhnya untuk ${chosen[0].name}.`
                : `Dibagi rata ke ${chosen.length} orang (÷${chosen.length}).`}
          </p>

          <Button variant="primary" block onClick={onClose}>
            Selesai
          </Button>
        </div>
      )}
    </BottomSheet>
  );
}
