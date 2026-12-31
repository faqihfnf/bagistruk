"use client";

import { useState, type Dispatch } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MoneyField, TextField } from "@/components/ui/field";
import { Money } from "@/components/ui/money";
import { Notice } from "@/components/ui/notice";
import type { ReceiptPreview } from "@/hooks/use-receipt-scan";
import { reviewProblems, summarizeDraft, type BillDraft, type DraftAction } from "@/lib/bill-draft";
import { AdjustmentEditor } from "./adjustment-editor";
import { ItemEditor } from "./item-editor";
import { MismatchBanner } from "./mismatch-banner";
import { ReceiptPanel } from "./receipt-panel";
import { ReceiptSheet } from "./receipt-sheet";

interface ReviewStepProps {
  draft: BillDraft;
  dispatch: Dispatch<DraftAction>;
  preview: ReceiptPreview | null;
  uploadWarning: string | null;
  onBack: () => void;
  onNext: () => void;
}

export function ReviewStep({ draft, dispatch, preview, uploadWarning, onBack, onNext }: ReviewStepProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const summary = summarizeDraft(draft);
  const problems = reviewProblems(draft);
  const hasReceipt = preview !== null || draft.receiptImageKey !== null;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-xl font-extrabold tracking-[-0.02em]">Cek ulang isi struk</h1>
        <p className="text-sm text-ink-soft">Angka di halaman ini yang dipakai untuk menghitung bagian tiap orang.</p>
      </div>

      {/* Desktop: items on the left, the receipt photo and totals on the right while scrolling. */}
      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Nama restoran atau merchant"
              value={draft.merchantName}
              maxLength={160}
              placeholder="Misal: Warung Bu Sri"
              onChange={(event) => dispatch({ type: "setField", field: "merchantName", value: event.target.value })}
            />
            <TextField
              label="Judul acara"
              value={draft.title}
              maxLength={160}
              placeholder={draft.merchantName || "Misal: Makan siang tim"}
              onChange={(event) => dispatch({ type: "setField", field: "title", value: event.target.value })}
            />
          </div>

          {hasReceipt && (
            // With a fresh scan the photo already sits in the right column on desktop.
            <Button variant="warning" block className={preview ? "lg:hidden" : undefined} onClick={() => setSheetOpen(true)}>
              Lihat struk asli
            </Button>
          )}

          {uploadWarning && (
            <Notice tone="warning" title="Foto struk tidak tersimpan">
              {uploadWarning} Tagihan tetap bisa dibuat, hanya tanpa lampiran foto.
            </Notice>
          )}

          <MismatchBanner
            computedTotal={summary.computedGrandTotal}
            receiptGrandTotal={draft.receiptGrandTotal}
            onShowReceipt={hasReceipt ? () => setSheetOpen(true) : undefined}
          />

          <ItemEditor items={draft.items} itemsTotal={summary.itemsTotal} dispatch={dispatch} />
          <AdjustmentEditor adjustments={draft.adjustments} dispatch={dispatch} />
        </div>

        <aside
          aria-label="Total dan langkah berikutnya"
          className="space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:pb-1 lg:pr-1"
        >
          {preview && <ReceiptPanel preview={preview} onEnlarge={() => setSheetOpen(true)} className="hidden lg:block" />}

          <Card tone="muted" className="space-y-2 p-3 text-sm">
            <dl className="space-y-1.5">
              <div className="flex justify-between gap-2">
                <dt>Subtotal menu</dt>
                <dd>
                  <Money value={summary.itemsTotal} />
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Biaya tambahan</dt>
                <dd>
                  <Money value={summary.feesTotal} sign="+" />
                </dd>
              </div>
              <div className="flex justify-between gap-2 text-emerald-900">
                <dt>Diskon</dt>
                <dd>
                  <Money value={summary.discountsTotal} sign="-" />
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2 border-t-2 border-ink pt-2 font-extrabold">
                <dt>Total hitung</dt>
                <dd>
                  <Money value={summary.computedGrandTotal} className="text-base" />
                </dd>
              </div>
            </dl>
            <MoneyField
              label="Total yang tertera di struk"
              value={draft.receiptGrandTotal}
              onValueChange={(value) => dispatch({ type: "setReceiptGrandTotal", value })}
              hint="Dipakai untuk mengecek selisih. Tidak mengubah bagian tiap orang."
            />
          </Card>

          {problems.length > 0 && (
            <Notice tone="info" title="Lengkapi dulu sebelum lanjut">
              <ul className="list-disc space-y-0.5 pl-4">
                {problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            </Notice>
          )}

          <div className="space-y-2">
            <Button variant="primary" block disabled={problems.length > 0} onClick={onNext}>
              Lanjut bagi ke teman
            </Button>
            <Button variant="muted" block onClick={onBack}>
              Ulangi dari foto
            </Button>
          </div>
        </aside>
      </div>

      <ReceiptSheet open={sheetOpen} onClose={() => setSheetOpen(false)} preview={preview} />
    </div>
  );
}
