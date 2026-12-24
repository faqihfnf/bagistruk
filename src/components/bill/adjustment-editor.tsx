"use client";

import type { Dispatch } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MoneyField, SegmentedControl, TextField } from "@/components/ui/field";
import type { DraftAction, DraftAdjustment } from "@/lib/bill-draft";
import type { AllocationMethod } from "@/lib/split-calculator";
import { RemoveButton } from "./item-editor";

const ALLOCATION_OPTIONS: Array<{ value: AllocationMethod; label: string }> = [
  { value: "PROPORTIONAL", label: "Sesuai pesanan" },
  { value: "EQUAL", label: "Sama rata" },
];

function AdjustmentRow({ adjustment, dispatch }: { adjustment: DraftAdjustment; dispatch: Dispatch<DraftAction> }) {
  const isFee = adjustment.type === "FEE";
  const update = (patch: Partial<Omit<DraftAdjustment, "id" | "type">>) =>
    dispatch({ type: "updateAdjustment", id: adjustment.id, patch });

  return (
    <li className="space-y-2 px-3 py-3">
      <div className="flex items-end gap-2">
        <TextField
          label={isFee ? "Nama biaya" : "Nama diskon"}
          value={adjustment.label}
          maxLength={120}
          placeholder={isFee ? "Misal: Ongkir, PB1, Service" : "Misal: Voucher promo"}
          onChange={(event) => update({ label: event.target.value })}
          className="flex-1"
        />
        <RemoveButton
          label={`Hapus ${adjustment.label || (isFee ? "biaya" : "diskon")}`}
          onClick={() => dispatch({ type: "removeAdjustment", id: adjustment.id })}
        />
      </div>
      <div className="grid gap-2">
        <MoneyField label="Nominal" value={adjustment.amount} onValueChange={(amount) => update({ amount })} />
        <SegmentedControl
          legend="Dibagi"
          value={adjustment.allocation}
          options={ALLOCATION_OPTIONS}
          onChange={(allocation) => update({ allocation })}
        />
      </div>
    </li>
  );
}

function AdjustmentGroup({
  title,
  type,
  adjustments,
  dispatch,
}: {
  title: string;
  type: DraftAdjustment["type"];
  adjustments: DraftAdjustment[];
  dispatch: Dispatch<DraftAction>;
}) {
  return (
    <div>
      <h3 className="px-3 pt-3 text-xs font-extrabold">{title}</h3>
      {adjustments.length === 0 ? (
        <p className="px-3 py-2 text-xs text-ink-soft">Tidak ada.</p>
      ) : (
        <ul className="divide-y-2 divide-dashed divide-ink/25">
          {adjustments.map((adjustment) => (
            <AdjustmentRow key={adjustment.id} adjustment={adjustment} dispatch={dispatch} />
          ))}
        </ul>
      )}
      <div className="px-3 pb-3">
        <Button size="sm" block onClick={() => dispatch({ type: "addAdjustment", adjustmentType: type })}>
          {type === "FEE" ? "Tambah biaya" : "Tambah diskon"}
        </Button>
      </div>
    </div>
  );
}

export function AdjustmentEditor({
  adjustments,
  dispatch,
}: {
  adjustments: DraftAdjustment[];
  dispatch: Dispatch<DraftAction>;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="space-y-1 border-b-2 border-ink px-3 py-2.5">
        <h2 className="text-sm font-extrabold">Biaya dan diskon</h2>
        <p className="text-xs text-ink-soft">
          Sesuai pesanan: makin besar pesanan, makin besar porsinya. Sama rata: dibagi sama ke yang ikut
          pesan.
        </p>
      </div>
      <AdjustmentGroup
        title="Biaya tambahan (ongkir, pajak, layanan)"
        type="FEE"
        adjustments={adjustments.filter((adj) => adj.type === "FEE")}
        dispatch={dispatch}
      />
      <div className="border-t-2 border-dashed border-ink/25">
        <AdjustmentGroup
          title="Diskon dan voucher"
          type="DISCOUNT"
          adjustments={adjustments.filter((adj) => adj.type === "DISCOUNT")}
          dispatch={dispatch}
        />
      </div>
    </Card>
  );
}
