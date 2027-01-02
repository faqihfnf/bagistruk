"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { StatusBadge } from "@/components/bill/status-badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Money } from "@/components/ui/money";
import type { PaymentStatus } from "@/lib/bill-view";

interface SamplePerson {
  name: string;
  status: PaymentStatus;
  /** Shown until the intro reaches the friends, then `status` takes over. */
  startsAs?: PaymentStatus;
}

const PEOPLE: SamplePerson[] = [
  { name: "Faqih", status: "PAID" },
  // Turns "menunggu" after the intro, as if Rina just sent her transfer.
  { name: "Rina", status: "PENDING", startsAs: "UNPAID" },
  { name: "Budi", status: "UNPAID" },
];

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
};

const total =
  SAMPLE.items.reduce((sum, item) => sum + item.price, 0) + SAMPLE.fee.amount - SAMPLE.discount.amount;

/*
 * The intro plays once on load, top to bottom like the scan it shows: a scan line sweeps the card,
 * each line appears as it passes, then the total and the friends. Times are ms after load. It ends
 * in under five seconds, and under prefers-reduced-motion the finished card shows at once.
 */
const SCAN_START = 150;
const ITEMS_START = 450;
const ITEM_STEP = 200;
const STATUS_CHANGE_AT = 2800;

/** Wraps children in an entrance animation that starts `delay` ms after load. */
function Enter({
  kind = "rise",
  delay,
  as: Tag = "span",
  className,
  children,
}: {
  kind?: "rise" | "pop";
  delay: number;
  as?: "span" | "div" | "li";
  className?: string;
  children: ReactNode;
}) {
  const style: CSSProperties = { animationDelay: `${delay}ms` };
  return (
    <Tag
      style={style}
      className={cn(kind === "rise" ? "animate-rise" : "animate-pop", "motion-reduce:animate-none", className)}
    >
      {children}
    </Tag>
  );
}

/** Rina's status: her starting one until the intro reaches the friends, then the final one. */
function useStatuses() {
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setArrived(true), STATUS_CHANGE_AT);
    return () => clearTimeout(timer);
  }, []);
  return (person: SamplePerson): PaymentStatus => (arrived ? person.status : (person.startsAs ?? person.status));
}

export function ReceiptIllustration() {
  const statusOf = useStatuses();
  const feesAt = ITEMS_START + SAMPLE.items.length * ITEM_STEP;
  const peopleAt = feesAt + 500;

  return (
    <Card as="figure" className="relative overflow-hidden p-4" aria-label="Contoh hasil pembacaan struk">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 animate-scan-once motion-reduce:hidden"
        style={{ animationDelay: `${SCAN_START}ms` }}
      >
        <span className="block h-10 -translate-y-full bg-cta/15" />
        <span className="block h-1 -translate-y-10 border-y border-ink bg-cta" />
      </span>

      <div className="flex items-start justify-between gap-3 border-b-2 border-dashed border-ink/25 pb-3">
        <div className="space-y-1">
          <Enter
            delay={SCAN_START}
            className="inline-block rounded border border-ink bg-paid px-1.5 py-0.5 text-[10px] font-extrabold"
          >
            Contoh · GoFood terbaca otomatis
          </Enter>
          <Enter as="div" delay={SCAN_START + 100} className="text-sm font-extrabold">
            {SAMPLE.merchant}
          </Enter>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold text-ink-soft">TOTAL</p>
          <Enter kind="pop" delay={peopleAt - 100} className="inline-block">
            <Money value={total} className="text-sm font-extrabold" />
          </Enter>
        </div>
      </div>

      <ul className="space-y-2.5 py-3 text-xs">
        {SAMPLE.items.map((item, index) => {
          const at = ITEMS_START + index * ITEM_STEP;
          return (
            <Enter as="li" key={item.name} delay={at} className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <p className="flex flex-wrap items-center gap-1.5 font-bold">
                  {item.name}
                  {item.sharedBy && (
                    <Enter
                      kind="pop"
                      delay={at + 300}
                      className="inline-block rounded border border-ink bg-info px-1.5 py-0.5 font-mono text-[10px] font-extrabold tabular-nums"
                    >
                      ÷{item.sharedBy}
                    </Enter>
                  )}
                </p>
                {item.struckPrice && (
                  <p className="flex flex-wrap items-center gap-1.5">
                    <Money value={item.struckPrice} className="text-[11px] text-ink-soft line-through" />
                    <Enter
                      kind="pop"
                      delay={at + 300}
                      className="inline-block rounded border border-ink bg-muted px-1.5 text-[10px] font-bold"
                    >
                      Harga coret diabaikan
                    </Enter>
                  </p>
                )}
              </div>
              <Money value={item.price} className="shrink-0 font-extrabold" />
            </Enter>
          );
        })}
      </ul>

      <dl className="space-y-1 border-t-2 border-dashed border-ink/20 pt-2 text-xs">
        <Enter as="div" delay={feesAt} className="flex justify-between gap-2 text-ink-soft">
          <dt>{SAMPLE.fee.label} (proporsional)</dt>
          <dd>
            <Money value={SAMPLE.fee.amount} sign="+" className="font-bold" />
          </dd>
        </Enter>
        <Enter as="div" delay={feesAt + 150} className="flex justify-between gap-2 text-emerald-800">
          <dt>{SAMPLE.discount.label}</dt>
          <dd>
            <Money value={SAMPLE.discount.amount} sign="-" className="font-bold" />
          </dd>
        </Enter>
      </dl>

      <ul className="mt-3 flex flex-wrap gap-1.5 border-t-2 border-ink pt-3" aria-label="Status pembayaran teman">
        {PEOPLE.map((person, index) => {
          const status = statusOf(person);
          return (
            <Enter
              as="li"
              kind="pop"
              key={person.name}
              delay={peopleAt + index * 150}
              className="flex items-center gap-1.5 rounded-md border border-ink bg-surface px-2 py-1 text-[11px] font-extrabold"
            >
              {person.name}
              {/* Keyed by status so a change pops the new badge in. */}
              <StatusBadge key={status} status={status} className="animate-pop motion-reduce:animate-none" />
            </Enter>
          );
        })}
      </ul>
    </Card>
  );
}
