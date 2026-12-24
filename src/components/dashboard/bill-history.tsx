"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SegmentedControl, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { useToast } from "@/components/ui/toast";
import {
  BILL_HISTORY_LIMIT,
  filterHistory,
  historyStatus,
  summarizeHistory,
  type BillSummary,
  type HistoryFilter,
} from "@/lib/bill-history";
import { BillHistoryCard } from "./bill-history-card";
import { HistoryStatsStrip } from "./history-stats";

const FILTERS: Array<{ value: HistoryFilter; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "PENDING", label: "Belum lunas" },
  { value: "PAID", label: "Lunas semua" },
];

interface BillHistoryProps {
  bills: BillSummary[];
  truncated: boolean;
  /** Server time of the render, so expiry reads the same on the server and in the browser. */
  now: string;
}

export function BillHistory({ bills, truncated, now }: BillHistoryProps) {
  const router = useRouter();
  const toast = useToast();
  const [filter, setFilter] = useState<HistoryFilter>("ALL");
  const [query, setQuery] = useState("");
  // Hides a deleted bill at once instead of waiting for the refreshed server list.
  const [removed, setRemoved] = useState<ReadonlySet<string>>(() => new Set());

  const at = useMemo(() => new Date(now), [now]);
  const kept = useMemo(() => bills.filter((bill) => !removed.has(bill.slug)), [bills, removed]);
  const stats = useMemo(() => summarizeHistory(kept, at), [kept, at]);
  const shown = useMemo(() => filterHistory(kept, filter, query, at), [kept, filter, query, at]);

  const onDeleted = (slug: string, imagesLeft: number) => {
    setRemoved((current) => new Set(current).add(slug));
    toast(imagesLeft > 0 ? "Struk dihapus. Sebagian foto terhapus otomatis dalam 30 hari." : "Struk dihapus");
    router.refresh();
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Struk saya</h1>
        <p className="text-sm text-ink-soft">Pantau siapa yang sudah bayar di setiap tagihan yang kamu buat.</p>
      </div>

      <HistoryStatsStrip stats={stats} />

      {kept.length === 0 ? (
        <Card className="space-y-3 p-6 text-center">
          <h2 className="text-base font-extrabold">Belum ada struk</h2>
          <p className="mx-auto max-w-sm text-sm text-ink-soft">
            Foto struk, bagi per menu, lalu kirim link-nya ke grup. Setiap tagihan yang kamu terbitkan tercatat di sini.
          </p>
          <Link href="/dashboard/new" className={buttonClasses({ variant: "primary" })}>
            <Plus aria-hidden="true" className="size-4" strokeWidth={3} />
            Scan struk pertama
          </Link>
        </Card>
      ) : (
        <>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <SegmentedControl
              legend="Saring struk"
              hideLegend
              value={filter}
              options={FILTERS}
              onChange={setFilter}
              className="md:w-96"
            />
            <TextField
              label="Cari struk"
              labelClassName="sr-only"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari judul atau merchant..."
              className="md:w-64"
            />
          </div>

          {truncated && (
            <Notice tone="info" title={`Menampilkan ${BILL_HISTORY_LIMIT} struk terbaru`}>
              Struk yang lebih lama tetap bisa dibuka lewat link-nya.
            </Notice>
          )}

          <p aria-live="polite" className="sr-only">
            {shown.length} struk ditampilkan
          </p>
          <section aria-label="Daftar struk" className="space-y-3">
            {shown.length === 0 ? (
              <Card className="p-6 text-center">
                <h2 className="text-sm font-extrabold">Tidak ada struk yang cocok</h2>
                <p className="text-xs text-ink-soft">Coba ubah filter atau kata kunci pencarian.</p>
              </Card>
            ) : (
              shown.map((bill) => (
                <BillHistoryCard key={bill.slug} bill={bill} status={historyStatus(bill, at)} onDeleted={onDeleted} />
              ))
            )}
          </section>
        </>
      )}
    </div>
  );
}
