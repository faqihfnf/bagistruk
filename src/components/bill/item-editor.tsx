"use client";

import type { Dispatch } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { MoneyField, TextField } from "@/components/ui/field";
import { Money } from "@/components/ui/money";
import { QtyStepper } from "@/components/ui/qty-stepper";
import {
  MAX_ITEM_QTY,
  MIN_ITEM_QTY,
  unitPriceOf,
  withQty,
  withUnitPrice,
  type DraftAction,
  type DraftItem,
} from "@/lib/bill-draft";

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex size-11 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-unpaid text-lg font-extrabold leading-none"
    >
      <span aria-hidden="true">×</span>
    </button>
  );
}

function ItemRow({ item, index, dispatch }: { item: DraftItem; index: number; dispatch: Dispatch<DraftAction> }) {
  const low = item.confidence === "LOW";
  const update = (patch: Partial<Omit<DraftItem, "id">>) =>
    dispatch({ type: "updateItem", id: item.id, patch });

  return (
    <li className={cn("@container space-y-2 px-3 py-3", low && "bg-pending-soft")}>
      <div className="flex items-end gap-2">
        <TextField
          label={`Menu ${index + 1}`}
          value={item.name}
          maxLength={200}
          placeholder="Nama menu"
          onChange={(event) => update({ name: event.target.value })}
          className="flex-1"
        />
        <RemoveButton label={`Hapus ${item.name || `menu ${index + 1}`}`} onClick={() => dispatch({ type: "removeItem", id: item.id })} />
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 @sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
        <QtyStepper
          label="Qty"
          value={item.qty}
          min={MIN_ITEM_QTY}
          max={MAX_ITEM_QTY}
          itemName={item.name}
          onValueChange={(qty) => update(withQty(item, qty))}
        />
        <MoneyField
          label="Harga satuan"
          value={unitPriceOf(item)}
          onValueChange={(unitPrice) => update(withUnitPrice(item, unitPrice))}
          hint={
            item.lineTotal % item.qty !== 0 ? (
              <>
                Dibulatkan dari <Money value={item.lineTotal} /> ÷ {item.qty}
              </>
            ) : undefined
          }
        />
        <MoneyField
          label="Total"
          value={item.lineTotal}
          onValueChange={(lineTotal) => update({ lineTotal })}
          className="col-start-2 @sm:col-start-auto"
        />
      </div>
      {low && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold">Teks atau angka kurang jelas di foto. Cocokkan dengan struk asli.</p>
          <Button size="sm" variant="warning" onClick={() => update({ confidence: "HIGH" })}>
            Sudah benar
          </Button>
        </div>
      )}
    </li>
  );
}

export function ItemEditor({
  items,
  itemsTotal,
  dispatch,
}: {
  items: DraftItem[];
  itemsTotal: number;
  dispatch: Dispatch<DraftAction>;
}) {
  const lowCount = items.filter((item) => item.confidence === "LOW").length;

  return (
    <Card className="overflow-hidden">
      <div className="flex items-baseline justify-between gap-2 border-b-2 border-ink px-3 py-2.5">
        <h2 className="text-sm font-extrabold">Daftar menu</h2>
        <Money value={itemsTotal} className="text-sm font-bold" />
      </div>
      {lowCount > 0 && (
        <p className="border-b-2 border-dashed border-ink/30 bg-pending-soft px-3 py-2 text-xs font-bold">
          {lowCount} baris ditandai kuning karena perlu dicek ulang.
        </p>
      )}
      {items.length === 0 ? (
        <p className="px-3 py-4 text-sm text-ink-soft">Belum ada menu. Tambahkan satu per satu sesuai struk.</p>
      ) : (
        <ul className="divide-y-2 divide-dashed divide-ink/25">
          {items.map((item, index) => (
            <ItemRow key={item.id} item={item} index={index} dispatch={dispatch} />
          ))}
        </ul>
      )}
      <div className="border-t-2 border-ink p-3">
        <Button size="sm" block onClick={() => dispatch({ type: "addItem" })}>
          Tambah menu
        </Button>
      </div>
    </Card>
  );
}

export { RemoveButton };
