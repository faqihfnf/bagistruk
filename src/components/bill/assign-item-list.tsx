"use client";

import { ChevronRight } from "lucide-react";
import { Money } from "@/components/ui/money";
import type { DraftItem, DraftParticipant } from "@/lib/bill-draft";

interface AssignItemListProps {
  items: DraftItem[];
  participants: DraftParticipant[];
  assignments: Record<string, string[]>;
  /** Opens the checklist of people for one menu. */
  onOpen: (itemId: string) => void;
}

export function AssignItemList({ items, participants, assignments, onOpen }: AssignItemListProps) {
  const byId = new Map(participants.map((p) => [p.id, p]));

  return (
    <ul className="space-y-2">
      {items.map((item) => {
        const owners = (assignments[item.id] ?? []).flatMap((id) => byId.get(id) ?? []);
        return (
          <li key={item.id}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => onOpen(item.id)}
              className="w-full space-y-2 rounded-xl border-2 border-ink bg-surface p-3 text-left shadow-hard-sm enabled:active:translate-x-[2px] enabled:active:translate-y-[2px] enabled:active:shadow-none"
            >
              <span className="flex items-start justify-between gap-2">
                <span className="text-sm font-bold">
                  {item.name}
                  {item.qty > 1 && <span className="font-mono text-xs text-ink-soft tabular-nums"> ×{item.qty}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {owners.length > 1 && (
                    <span className="rounded border-2 border-ink bg-info px-1.5 font-mono text-[11px] font-extrabold tabular-nums">
                      ÷{owners.length}
                    </span>
                  )}
                  <Money value={item.lineTotal} className="text-sm font-extrabold" />
                </span>
              </span>
              <span className="flex items-end justify-between gap-2">
                <span className="flex flex-wrap gap-1">
                  {owners.length === 0 ? (
                    <span className="rounded border-2 border-ink bg-unpaid px-1.5 py-0.5 text-[11px] font-bold">
                      Belum dipilih siapa pun
                    </span>
                  ) : (
                    owners.map((p) => (
                      <span
                        key={p.id}
                        className="rounded border-2 border-ink px-1.5 py-0.5 text-[11px] font-bold text-on-accent"
                        style={{ backgroundColor: p.avatarColor }}
                      >
                        {p.name}
                      </span>
                    ))
                  )}
                </span>
                <span className="flex shrink-0 items-center text-xs font-extrabold">
                  {owners.length === 0 ? "Pilih" : "Ubah"}
                  <ChevronRight aria-hidden="true" className="size-4" />
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
