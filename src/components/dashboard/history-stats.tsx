import { Card } from "@/components/ui/card";
import { Money } from "@/components/ui/money";
import type { HistoryStats } from "@/lib/bill-history";

export function HistoryStatsStrip({ stats }: { stats: HistoryStats }) {
  return (
    <section aria-label="Ringkasan" className="grid gap-3 md:grid-cols-3">
      <Card as="div" tone="pending" className="p-4">
        <h2 className="text-xs font-extrabold uppercase tracking-wide">Belum kembali</h2>
        <Money value={stats.outstanding} className="mt-1 block text-2xl font-extrabold" />
        <p className="mt-1 text-xs font-bold">
          dari <span className="tabular-nums">{stats.outstandingPeople}</span> orang di{" "}
          <span className="tabular-nums">{stats.activeCount}</span> struk aktif
        </p>
      </Card>
      <Card as="div" className="p-4">
        <h2 className="text-xs font-extrabold uppercase tracking-wide text-ink-soft">Struk aktif</h2>
        <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums">{stats.activeCount} struk</p>
        <p className="mt-1 text-xs font-semibold text-ink-soft">Masih menunggu pelunasan</p>
      </Card>
      <Card as="div" tone="paid" className="p-4">
        <h2 className="text-xs font-extrabold uppercase tracking-wide">Selesai lunas</h2>
        <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums">{stats.paidCount} struk</p>
        <p className="mt-1 text-xs font-bold">Semua peserta sudah bayar</p>
      </Card>
    </section>
  );
}
