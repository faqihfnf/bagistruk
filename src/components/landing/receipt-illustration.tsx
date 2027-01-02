"use client";

import { Link2, RotateCcw } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { StatusBadge } from "@/components/bill/status-badge";
import { cn } from "@/components/ui/cn";
import { Money } from "@/components/ui/money";
import { AVATAR_COLORS } from "@/lib/bill-draft";
import type { PaymentStatus } from "@/lib/bill-view";
import { calculateSplit } from "@/lib/split-calculator";

/*
 * The hero receipt acts out the headline once on load: the receipt prints, a scan line reads it,
 * each dish gets the people who ordered it, the shares and the bill link appear, then the friends'
 * statuses move as they pay. Times are ms after the story starts; it settles in about 7 seconds.
 * Under prefers-reduced-motion the finished receipt shows at once.
 */
const PRINT_MS = 900;
const SCAN_AT = PRINT_MS;
const ROWS_AT = SCAN_AT + 150;
const ROW_STEP = 200;
const SPLIT_AT = 2500;
const SPLIT_STEP = 220;
const PEOPLE_AT = 3600;
const PEOPLE_STEP = 160;
const LINK_AT = 4400;

interface SamplePerson {
  id: string;
  name: string;
  color: string;
  host?: boolean;
  /** Status changes after the link goes out, as if each friend just paid: [ms, status]. */
  timeline: [number, PaymentStatus][];
}

const PEOPLE: SamplePerson[] = [
  { id: "faqih", name: "Faqih", color: AVATAR_COLORS[0], host: true, timeline: [[0, "PAID"]] },
  {
    id: "rika",
    name: "Rika",
    color: AVATAR_COLORS[1],
    timeline: [
      [0, "UNPAID"],
      [5200, "PENDING"],
      [6400, "PAID"],
    ],
  },
  {
    id: "maryam",
    name: "Maryam",
    color: AVATAR_COLORS[2],
    timeline: [
      [0, "UNPAID"],
      [6900, "PENDING"],
    ],
  },
];

/** Illustration data. The total and each person's share come from the split calculator below. */
const SAMPLE = {
  merchant: "Ayam Bakar Mas Mono",
  meta: "Meja 7 · 19.42",
  link: "bagistruk.my.id/b/mas-mono",
  items: [
    { id: "taichan", qty: 1, name: "Sate Taichan Dada", lineTotal: 36_000, struck: 42_000, by: ["faqih"] },
    { id: "cakalang", qty: 1, name: "Nasi Bakar Cakalang", lineTotal: 28_000, struck: null, by: ["rika"] },
    { id: "madu", qty: 1, name: "Ayam Bakar Madu", lineTotal: 32_000, struck: null, by: ["maryam"] },
    { id: "kulit", qty: 3, name: "Sate Kulit", lineTotal: 54_000, struck: null, by: ["faqih", "rika", "maryam"] },
  ],
  fee: { id: "ongkir", label: "Ongkir dan layanan", amount: 20_500 },
  discount: { id: "voucher", label: "Voucher", amount: 25_000 },
};

const SPLIT = calculateSplit(
  SAMPLE.items.map(({ id, name, lineTotal }) => ({ id, name, lineTotal })),
  [
    { ...SAMPLE.fee, type: "FEE", allocation: "PROPORTIONAL" },
    { ...SAMPLE.discount, type: "DISCOUNT", allocation: "PROPORTIONAL" },
  ],
  PEOPLE.map(({ id, name }) => ({ id, name })),
  SAMPLE.items.flatMap((item) => item.by.map((participantId) => ({ billItemId: item.id, participantId })))
);

const shareOf = (id: string) => SPLIT.participants.find((p) => p.participantId === id)?.finalTotal ?? 0;
const personById = (id: string) => PEOPLE.find((person) => person.id === id);

/** Wraps children in an entrance animation that starts `delay` ms into the story. */
function Enter({
  kind = "rise",
  delay,
  as: Tag = "span",
  className,
  children,
}: {
  kind?: "rise" | "pop" | "scan-hit";
  delay: number;
  as?: "span" | "div" | "li" | "p";
  className?: string;
  children: ReactNode;
}) {
  const style: CSSProperties = { animationDelay: `${delay}ms` };
  const animation = { rise: "animate-rise", pop: "animate-pop", "scan-hit": "animate-scan-hit" }[kind];
  return (
    <Tag style={style} className={cn(animation, "motion-reduce:animate-none", className)}>
      {children}
    </Tag>
  );
}

/** How far the story has got, in ms, moving only at the moments a status changes. */
function useStoryClock(): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Reduced motion: no timers, the finished state at once.
      const frame = requestAnimationFrame(() => setNow(Number.POSITIVE_INFINITY));
      return () => cancelAnimationFrame(frame);
    }
    const moments = [...new Set(PEOPLE.flatMap((person) => person.timeline.map(([at]) => at)))].filter((at) => at > 0);
    const timers = moments.map((at) => setTimeout(() => setNow(at), at));
    return () => timers.forEach(clearTimeout);
  }, []);
  return now;
}

function statusAt(person: SamplePerson, now: number): PaymentStatus {
  return person.timeline.filter(([at]) => at <= now).at(-1)?.[1] ?? person.timeline[0][1];
}

function Initial({ person }: { person: SamplePerson }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-5 shrink-0 items-center justify-center rounded border border-ink text-[10px] font-extrabold text-on-accent"
      style={{ backgroundColor: person.color }}
    >
      {person.name.charAt(0)}
    </span>
  );
}

/** Saw-tooth torn edge at the foot of the receipt, in the paper and ink colours. */
function TornEdge() {
  const teeth = 16;
  const step = 100 / teeth;
  const zigzag = Array.from({ length: teeth }, (_, i) => `${(i + 0.5) * step},9 ${(i + 1) * step},1`).join(" ");
  return (
    <svg aria-hidden="true" viewBox="0 0 100 10" preserveAspectRatio="none" className="-mt-px block h-2.5 w-full">
      <polygon points={`0,0 0,1 ${zigzag} 100,0`} className="fill-surface" />
      <polyline
        points={`0,1 ${zigzag}`}
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-ink"
        strokeWidth={2}
      />
    </svg>
  );
}

function Receipt() {
  const now = useStoryClock();

  return (
    <figure
      aria-label="Contoh: struk difoto, dibagi per pesanan, lalu link tagihan dikirim ke teman"
      className="relative mx-auto w-full max-w-[340px] drop-shadow-[3px_3px_0_var(--color-ink)] md:mr-0"
    >
      <Enter
        kind="pop"
        delay={PRINT_MS - 200}
        className="absolute -left-2 -top-3 z-20 inline-block -rotate-3 rounded-md border-2 border-ink bg-paid px-2 py-0.5 text-[11px] font-extrabold"
      >
        Contoh hasil scan
      </Enter>

      <div className="animate-print motion-reduce:animate-none">
        <div className="relative overflow-hidden rounded-t-xl border-x-2 border-t-2 border-ink bg-surface px-4 pb-4 pt-6">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 animate-scan-once motion-reduce:hidden"
            style={{ animationDelay: `${SCAN_AT}ms` }}
          >
            <span className="block h-10 -translate-y-full bg-cta/15" />
            <span className="block h-1 -translate-y-10 border-y border-ink bg-cta" />
          </span>

          <header className="border-b-2 border-dashed border-ink/25 pb-3 text-center">
            <p className="text-sm font-extrabold uppercase tracking-wide">{SAMPLE.merchant}</p>
            <p className="font-mono text-[10px] text-ink-soft">{SAMPLE.meta}</p>
          </header>

          <ul className="space-y-1.5 py-3 text-xs">
            {SAMPLE.items.map((item, index) => {
              const readAt = ROWS_AT + index * ROW_STEP;
              const splitAt = SPLIT_AT + index * SPLIT_STEP;
              return (
                <Enter as="li" kind="scan-hit" key={item.id} delay={readAt} className="-mx-1.5 rounded px-1.5 py-0.5">
                  <div className="flex items-start justify-between gap-2 font-mono">
                    <p className="min-w-0 font-bold">
                      <span className="text-ink-soft">{item.qty}x </span>
                      {item.name}
                      {/* Who ordered it, right beside the dish; kept together when the name wraps. */}
                      <span className="ml-1.5 inline-flex items-center gap-0.5 whitespace-nowrap align-[-5px]">
                        {item.by.map((id, i) => {
                          const person = personById(id);
                          return person ? (
                            <Enter key={id} kind="pop" delay={splitAt + i * 90} className="inline-block">
                              <Initial person={person} />
                            </Enter>
                          ) : null;
                        })}
                        {item.by.length > 1 && (
                          <Enter
                            kind="pop"
                            delay={splitAt + item.by.length * 90}
                            className="ml-0.5 inline-block rounded border border-ink bg-info px-1 text-[10px] font-extrabold tabular-nums"
                          >
                            ÷{item.by.length}
                          </Enter>
                        )}
                        <span className="sr-only">{`, dipesan ${item.by.map((id) => personById(id)?.name).join(", ")}`}</span>
                      </span>
                    </p>
                    <Money value={item.lineTotal} className="shrink-0 font-extrabold" />
                  </div>
                  {item.struck && (
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <Money value={item.struck} className="text-[11px] text-ink-soft line-through" />
                      <Enter
                        kind="pop"
                        delay={readAt + 250}
                        className="inline-block rounded border border-ink bg-muted px-1.5 text-[10px] font-bold"
                      >
                        Harga coret diabaikan
                      </Enter>
                    </p>
                  )}
                </Enter>
              );
            })}
          </ul>

          <dl className="space-y-1 border-t-2 border-dashed border-ink/25 pt-2 font-mono text-xs">
            <Enter
              as="div"
              kind="scan-hit"
              delay={ROWS_AT + SAMPLE.items.length * ROW_STEP}
              className="flex justify-between gap-2 text-ink-soft"
            >
              <dt>{SAMPLE.fee.label}</dt>
              <dd>
                <Money value={SAMPLE.fee.amount} sign="+" className="font-bold" />
              </dd>
            </Enter>
            <Enter
              as="div"
              kind="scan-hit"
              delay={ROWS_AT + (SAMPLE.items.length + 1) * ROW_STEP}
              className="flex justify-between gap-2 text-success"
            >
              <dt>{SAMPLE.discount.label}</dt>
              <dd>
                <Money value={SAMPLE.discount.amount} sign="-" className="font-bold" />
              </dd>
            </Enter>
            <div className="flex justify-between gap-2 border-t-2 border-ink pt-1.5 text-sm font-extrabold">
              <dt>TOTAL</dt>
              <dd>
                <Money value={SPLIT.computedGrandTotal} />
              </dd>
            </div>
          </dl>

          <p className="mt-4 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wide text-ink-soft">
            <span aria-hidden="true" className="h-0 flex-1 border-t-2 border-dashed border-ink/25" />
            Bagian masing-masing
            <span aria-hidden="true" className="h-0 flex-1 border-t-2 border-dashed border-ink/25" />
          </p>

          <ul className="mt-2 space-y-1.5" aria-label="Bagian dan status pembayaran teman">
            {PEOPLE.map((person, index) => {
              const status = statusAt(person, now);
              return (
                <Enter
                  as="li"
                  key={person.id}
                  delay={PEOPLE_AT + index * PEOPLE_STEP}
                  className="flex items-center gap-2 text-xs font-extrabold"
                >
                  <Initial person={person} />
                  <span className="min-w-0 flex-1 truncate">{person.name}</span>
                  <Money value={shareOf(person.id)} className="font-extrabold" />
                  <span className="flex w-[78px] justify-end">
                    {/* Keyed by status so each change pops the new badge in. */}
                    <StatusBadge
                      key={status}
                      status={status}
                      host={person.host}
                      className="animate-pop motion-reduce:animate-none"
                    />
                  </span>
                </Enter>
              );
            })}
          </ul>

          <Enter
            kind="pop"
            delay={LINK_AT}
            as="div"
            className="mt-3 flex items-center gap-2 rounded-lg border-2 border-ink bg-canvas px-2 py-1.5 text-[11px]"
          >
            <Link2 aria-hidden="true" className="size-4 shrink-0" strokeWidth={2.5} />
            <span className="min-w-0 flex-1 truncate font-mono">{SAMPLE.link}</span>
            <span className="shrink-0 rounded border border-ink bg-cta px-1.5 font-extrabold text-on-accent">
              Terkirim
            </span>
          </Enter>
        </div>
        <TornEdge />
      </div>
    </figure>
  );
}

/** The animated receipt plus a replay control; remounting with a new key restarts the story. */
export function ReceiptIllustration() {
  const [run, setRun] = useState(0);
  return (
    <div className="space-y-1">
      <Receipt key={run} />
      <div className="flex justify-center md:justify-end motion-reduce:hidden">
        <button
          type="button"
          onClick={() => setRun((n) => n + 1)}
          className="inline-flex min-h-11 items-center gap-1.5 px-2 text-xs font-extrabold text-ink-soft hover:text-ink"
        >
          <RotateCcw aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
          Putar ulang contoh
        </button>
      </div>
    </div>
  );
}
