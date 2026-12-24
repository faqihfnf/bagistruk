import { StatusBadge } from "@/components/bill/status-badge";
import { Card } from "@/components/ui/card";
import { Money } from "@/components/ui/money";
import type { PaymentStatus } from "@/lib/bill-view";

/** Illustration only. The total is derived from the lines below so the example always adds up. */
const SAMPLE = {
  merchant: "Ayam Bakar Mas Mono",
  items: [
    { name: "Sate Taichan Dada (10 tusuk)", price: 36_000, struckPrice: 42_000, sharedBy: null },
    { name: "Nasi Bakar Cakalang", price: 28_000, struckPrice: null, sharedBy: null },
    { name: "Sate Kulit", price: 54_000, struckPrice: null, sharedBy: 4 },
  ],
  fee: { label: "Ongkir dan layanan", amount: 20_500 },
  discount: { label: "Voucher GoFood", amount: 25_000 },
  people: [
    { name: "Faqih", status: "PAID" },
    { name: "Rina", status: "PENDING" },
    { name: "Budi", status: "UNPAID" },
  ] satisfies Array<{ name: string; status: PaymentStatus }>,
};

const total =
  SAMPLE.items.reduce((sum, item) => sum + item.price, 0) + SAMPLE.fee.amount - SAMPLE.discount.amount;

export function ReceiptIllustration() {
  return (
    <Card as="figure" className="p-4" aria-label="Contoh hasil pembacaan struk">
      <div className="flex items-start justify-between gap-3 border-b-2 border-dashed border-ink/25 pb-3">
        <div className="space-y-1">
          <span className="inline-block rounded border border-ink bg-paid px-1.5 py-0.5 text-[10px] font-extrabold">
            Contoh · GoFood terbaca otomatis
          </span>
          <p className="text-sm font-extrabold">{SAMPLE.merchant}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold text-ink-soft">TOTAL</p>
          <Money value={total} className="text-sm font-extrabold" />
        </div>
      </div>

      <ul className="space-y-2.5 py-3 text-xs">
        {SAMPLE.items.map((item) => (
          <li key={item.name} className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <p className="flex flex-wrap items-center gap-1.5 font-bold">
                {item.name}
                {item.sharedBy && (
                  <span className="rounded border border-ink bg-info px-1.5 py-0.5 font-mono text-[10px] font-extrabold tabular-nums">
                    ÷{item.sharedBy}
                  </span>
                )}
              </p>
              {item.struckPrice && (
                <p className="flex flex-wrap items-center gap-1.5">
                  <Money value={item.struckPrice} className="text-[11px] text-ink-soft line-through" />
                  <span className="rounded border border-ink bg-muted px-1.5 text-[10px] font-bold">
                    Harga coret diabaikan
                  </span>
                </p>
              )}
            </div>
            <Money value={item.price} className="shrink-0 font-extrabold" />
          </li>
        ))}
      </ul>

      <dl className="space-y-1 border-t-2 border-dashed border-ink/20 pt-2 text-xs">
        <div className="flex justify-between gap-2 text-ink-soft">
          <dt>{SAMPLE.fee.label} (proporsional)</dt>
          <dd>
            <Money value={SAMPLE.fee.amount} sign="+" className="font-bold" />
          </dd>
        </div>
        <div className="flex justify-between gap-2 text-emerald-800">
          <dt>{SAMPLE.discount.label}</dt>
          <dd>
            <Money value={SAMPLE.discount.amount} sign="-" className="font-bold" />
          </dd>
        </div>
      </dl>

      <ul className="mt-3 flex flex-wrap gap-1.5 border-t-2 border-ink pt-3" aria-label="Status pembayaran teman">
        {SAMPLE.people.map((person) => (
          <li
            key={person.name}
            className="flex items-center gap-1.5 rounded-md border border-ink bg-surface px-2 py-1 text-[11px] font-extrabold"
          >
            {person.name}
            <StatusBadge status={person.status} />
          </li>
        ))}
      </ul>
    </Card>
  );
}
