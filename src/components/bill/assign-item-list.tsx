"use client";

import { cn } from "@/components/ui/cn";
import { Money } from "@/components/ui/money";
import type { DraftItem, DraftParticipant } from "@/lib/bill-draft";

interface AssignItemListProps {
  items: DraftItem[];
  participants: DraftParticipant[];
  assignments: Record<string, string[]>;
  selectedId: string | null;
  onToggle: (itemId: string) => void;
}

export function AssignItemList({ items, participants, assignments, selectedId, onToggle }: AssignItemListProps) {
  const byId = new Map(participants.map((p) => [p.id, p]));

  return (
    <ul className="space-y-2">
      {items.map((item) => {
        const owners = (assignments[item.id] ?? []).flatMap((id) => byId.get(id) ?? []);
        const mine = selectedId !== null && owners.some((p) => p.id === selectedId);
        return (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={mine}
              onClick={() => onToggle(item.id)}
              className={cn(
                "w-full space-y-2 rounded-xl border-2 border-ink p-3 text-left",
                mine ? "bg-info-soft shadow-hard-sm" : "bg-surface"
              )}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="text-sm font-bold">
                  {item.name}
                  {item.qty > 1 && <span className="font-mono text-xs text-ink-soft"> ×{item.qty}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {owners.length > 1 && (
                    <span className="rounded border-2 border-ink bg-info px-1.5 font-mono text-[11px] font-extrabold">
                      ÷{owners.length}
                    </span>
                  )}
                  <Money value={item.lineTotal} className="text-sm font-extrabold" />
                </span>
              </span>
              <span className="flex flex-wrap gap-1">
                {owners.length === 0 ? (
                  <span className="rounded border-2 border-ink bg-unpaid px-1.5 py-0.5 text-[11px] font-bold">
                    Belum dipilih siapa pun
                  </span>
                ) : (
                  owners.map((p) => (
                    <span
                      key={p.id}
                      className="rounded border-2 border-ink px-1.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.name}
                    </span>
                  ))
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
