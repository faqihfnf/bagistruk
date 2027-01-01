"use client";

import { ArrowRight, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useReducer, useState } from "react";
import { AssignItemList } from "@/components/bill/assign-item-list";
import { AssignSheet } from "@/components/bill/assign-sheet";
import { ParticipantTotals } from "@/components/bill/participant-totals";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Money } from "@/components/ui/money";
import { draftReducer, summarizeDraft } from "@/lib/bill-draft";
import { demoDraft } from "./demo-bill";

/**
 * The real step-3 interaction on an example bill, without an account. Totals come from the same
 * reducer and split calculator as the app, so what visitors try here is exactly what they get.
 */
export function SplitDemo({ startHref }: { startHref: string }) {
  const [draft, dispatch] = useReducer(draftReducer, undefined, demoDraft);
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const summary = summarizeDraft(draft);
  const openItem = draft.items.find((item) => item.id === openItemId) ?? null;
  const balanced = summary.unassignedItemIds.length === 0 && summary.participantsTotalSum === summary.computedGrandTotal;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
      <Card as="div" className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-extrabold">Ketuk menu, lalu centang siapa yang memesannya</p>
          <Button size="sm" variant="muted" onClick={() => dispatch({ type: "replace", draft: demoDraft() })}>
            <RotateCcw aria-hidden="true" className="size-4" /> Ulangi contoh
          </Button>
        </div>
        <AssignItemList
          items={draft.items}
          participants={draft.participants}
          assignments={draft.assignments}
          onOpen={setOpenItemId}
        />
        <AssignSheet
          item={openItem}
          participants={draft.participants}
          selectedIds={openItem ? (draft.assignments[openItem.id] ?? []) : []}
          onChange={(participantIds) => {
            if (openItem) dispatch({ type: "setItemAssignees", itemId: openItem.id, participantIds });
          }}
          onClose={() => setOpenItemId(null)}
        />
        <dl className="space-y-1 border-t-2 border-dashed border-ink/30 pt-2 text-xs">
          {draft.adjustments.map((adjustment) => (
            <div key={adjustment.id} className="flex justify-between gap-2">
              <dt className="text-ink-soft">{adjustment.label} (dibagi sesuai porsi)</dt>
              <dd>
                <Money value={adjustment.amount} sign={adjustment.type === "FEE" ? "+" : "-"} className="font-bold" />
              </dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="space-y-3 lg:sticky lg:top-20">
        <ParticipantTotals participants={draft.participants} summary={summary} />
        <p
          role="status"
          className={cn(
            "rounded-xl border-2 border-ink px-3 py-2 text-xs font-bold",
            balanced ? "bg-paid" : "bg-pending"
          )}
        >
          {balanced ? (
            <>
              Jumlah semua bagian <Money value={summary.participantsTotalSum} /> sama persis dengan total struk, tanpa
              selisih Rp1.
            </>
          ) : (
            <>Masih ada menu yang belum dipilih siapa pun. Ketuk menunya, lalu centang pemesannya.</>
          )}
        </p>
        <Link href={startHref} className={buttonClasses({ variant: "primary", block: true })}>
          Bagi struk punyamu <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </div>
  );
}
