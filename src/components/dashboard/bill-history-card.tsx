"use client";

import { Copy, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Money } from "@/components/ui/money";
import { useCopyWithToast } from "@/hooks/use-copy-with-toast";
import type { BillSummary, HistoryStatus } from "@/lib/bill-history";
import { errorMessage } from "@/lib/client/api";
import { deleteBill } from "@/lib/client/endpoints";
import { formatDate } from "@/lib/format-date";

const BADGES: Record<HistoryStatus, { label: string; className: string }> = {
  PAID: { label: "LUNAS SEMUA", className: "bg-paid" },
  PENDING: { label: "MENUNGGU", className: "bg-pending" },
  EXPIRED: { label: "KEDALUWARSA", className: "bg-muted" },
};

const badgeClasses = "inline-block whitespace-nowrap rounded border border-ink px-1.5 py-0.5 text-[10px] font-extrabold leading-none";

interface BillHistoryCardProps {
  bill: BillSummary;
  status: HistoryStatus;
  /** Called after the server confirmed the delete; `imagesLeft` counts images R2 kept. */
  onDeleted: (slug: string, imagesLeft: number) => void;
}

export function BillHistoryCard({ bill, status, onDeleted }: BillHistoryCardProps) {
  const copy = useCopyWithToast();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const paid = status === "PAID";
  const badge = BADGES[status];
  const percent = bill.participantCount > 0 ? Math.round((bill.paidCount / bill.participantCount) * 100) : 0;

  const remove = async () => {
    setDeleting(true);
    setError(null);
    try {
      const { imagesLeft } = await deleteBill(bill.slug);
      onDeleted(bill.slug, imagesLeft);
    } catch (cause) {
      setError(errorMessage(cause, "Struk gagal dihapus. Coba lagi."));
      setDeleting(false);
    }
  };

  return (
    <Card as="article" aria-labelledby={`bill-${bill.slug}`} className="p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className={cn(badgeClasses, badge.className)}>{badge.label}</span>
            {bill.pendingCount > 0 && (
              <span className={cn(badgeClasses, "bg-info")}>
                <span className="tabular-nums">{bill.pendingCount}</span> PERLU DICEK
              </span>
            )}
            <time dateTime={bill.createdAt} className="text-[11px] font-semibold text-ink-soft">
              {formatDate(bill.createdAt)}
            </time>
          </div>
          <h3 id={`bill-${bill.slug}`} className="break-words text-base font-extrabold leading-snug">
            {bill.title}
          </h3>
          {bill.merchantName && bill.merchantName !== bill.title && (
            <p className="break-words text-xs font-medium text-ink-soft">{bill.merchantName}</p>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-2 border-t-2 border-dashed border-ink/25 pt-2 md:block md:shrink-0 md:border-0 md:pt-0 md:text-right">
          <p className="text-[11px] font-bold text-ink-soft">{paid ? "Total struk" : "Sisa belum kembali"}</p>
          <p className="whitespace-nowrap">
            <Money value={paid ? bill.total : bill.unpaidAmount} className="text-base font-extrabold" />
            {!paid && (
              <span className="ml-1.5 text-xs font-bold text-ink-soft">
                / <Money value={bill.total} />
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-3 border-t-2 border-dashed border-ink/25 pt-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-2.5 md:max-w-xs">
          <div
            role="progressbar"
            aria-label="Peserta yang sudah lunas"
            aria-valuemin={0}
            aria-valuemax={bill.participantCount}
            aria-valuenow={bill.paidCount}
            className="h-3 flex-1 overflow-hidden rounded-md border-2 border-ink bg-muted"
          >
            <div className="h-full bg-paid" style={{ width: `${percent}%` }} />
          </div>
          <span className="shrink-0 font-mono text-xs font-extrabold tabular-nums">
            {bill.paidCount}/{bill.participantCount} lunas
          </span>
        </div>

        {confirming ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="w-full text-xs font-extrabold md:w-auto">Hapus permanen? Link teman ikut mati.</p>
            <Button size="sm" variant="danger" loading={deleting} loadingLabel="Menghapus..." onClick={() => void remove()}>
              Ya, hapus
            </Button>
            <Button size="sm" disabled={deleting} onClick={() => setConfirming(false)}>
              Batal
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="flex-1 md:flex-none"
              onClick={() => void copy(`${window.location.origin}/b/${bill.slug}`, "Link tagihan")}
            >
              <Copy aria-hidden="true" className="size-4" />
              Salin link
            </Button>
            <Link
              href={`/b/${bill.slug}/manage`}
              className={buttonClasses({ size: "sm", variant: "warning", className: "flex-1 md:flex-none" })}
            >
              Kelola
            </Link>
            <Button
              size="sm"
              aria-label={`Hapus struk ${bill.title}`}
              className="min-w-11"
              onClick={() => {
                setError(null);
                setConfirming(true);
              }}
            >
              <Trash2 aria-hidden="true" className="size-4" />
            </Button>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs font-bold text-red-800">
          {error}
        </p>
      )}
    </Card>
  );
}
