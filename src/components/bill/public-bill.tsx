"use client";

import { useId, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Money } from "@/components/ui/money";
import { Notice } from "@/components/ui/notice";
import { useToast } from "@/components/ui/toast";
import { computeProgress, type ParticipantView, type PaymentStatus } from "@/lib/bill-view";
import { formatDate } from "@/lib/format-date";
import type { PublicBillPayload } from "@/server/bills/service";
import { ClaimPayment } from "./claim-payment";
import { ParticipantBreakdown } from "./participant-breakdown";
import { ReceiptSheet } from "./receipt-sheet";
import { StatusBadge } from "./status-badge";
import { TransferCard } from "./transfer-card";

type ParticipantPatch = Pick<ParticipantView, "status" | "hasProof">;

export function PublicBill({ payload }: { payload: PublicBillPayload }) {
  const { bill, media } = payload;
  const toast = useToast();
  const [patches, setPatches] = useState<Record<string, ParticipantPatch>>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const participants = bill.participants.map((p) => (patches[p.id] ? { ...p, ...patches[p.id] } : p));
  const progress = computeProgress(participants);
  const hasPayment = Boolean(bill.payment.accountNumber || bill.payment.qrisPayload);

  const handleClaimed = (id: string, result: { status: PaymentStatus; hasProof: boolean }) => {
    setPatches((current) => ({ ...current, [id]: result }));
    toast("Tercatat. Host akan mengecek lalu menandai lunas.");
  };

  return (
    <div className="space-y-4">
      {/* Desktop: the bill summary stays in view on the left while friends find their name on the right. */}
      <div className="space-y-4 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-4 lg:sticky lg:top-6">
          <Card className="p-4">
            {bill.merchantName && <p className="text-xs font-bold text-ink-soft">{bill.merchantName}</p>}
            <h1 className="text-xl font-extrabold leading-tight tracking-[-0.02em]">{bill.title}</h1>
            <div className="mt-3 flex items-baseline justify-between gap-3 border-t-2 border-dashed border-ink/30 pt-3">
              <span className="text-xs font-bold text-ink-soft">Total tagihan</span>
              <Money value={bill.totals.computed} className="text-lg font-extrabold" />
            </div>
            <p className="mt-1 text-xs text-ink-soft">
              {progress.totalCount} orang perlu bayar, {progress.paidCount} sudah lunas
            </p>
            {bill.receiptGrandTotal !== bill.totals.computed && (
              <p className="mt-1 text-xs text-ink-soft">
                Total tertulis di struk: <Money value={bill.receiptGrandTotal} />
              </p>
            )}
            {media.receiptImageUrl && (
              <Button size="sm" className="mt-3" onClick={() => setReceiptOpen(true)}>
                Lihat struk asli
              </Button>
            )}
          </Card>

          {bill.isExpired && (
            <Notice tone="warning" title="Tagihan ini sudah kedaluwarsa">
              Berlaku sampai {formatDate(bill.expiresAt)}. Rincian masih bisa dilihat, tapi status pembayaran tidak
              bisa diubah lagi dan foto struk sudah dihapus otomatis.
            </Notice>
          )}
          {media.unavailableReason && (
            <Notice tone="info" title="Gambar struk dan QRIS asli belum bisa ditampilkan">
              Penyimpanan gambar sedang tidak tersedia. Rincian dan nomor rekening tetap bisa dipakai.
            </Notice>
          )}
          {!hasPayment && (
            <Notice tone="warning" title="Host belum mengisi tujuan transfer">
              Tanyakan nomor rekening atau QRIS langsung ke Host.
            </Notice>
          )}
        </div>

        <section aria-labelledby="participants-heading" className="space-y-2.5">
          <h2 id="participants-heading" className="text-xs font-extrabold uppercase">
            Ketuk namamu untuk bayar
          </h2>
          {participants.map((participant) => (
            <ParticipantCard
              key={participant.id}
              participant={participant}
              open={openId === participant.id}
              onToggle={() => setOpenId((current) => (current === participant.id ? null : participant.id))}
            >
              <ParticipantBreakdown participant={participant} />
              {participant.isHost ? (
                <Notice tone="info" title="Bagian yang membayar struk">
                  {participant.name} sudah membayar seluruh struk, jadi bagian ini tidak perlu ditransfer.
                </Notice>
              ) : participant.finalTotal > 0 ? (
                <>
                  {hasPayment && (
                    <TransferCard
                      payment={bill.payment}
                      amount={participant.finalTotal}
                      qrisImageUrl={media.qrisImageUrl}
                    />
                  )}
                  <ClaimPayment
                    slug={bill.slug}
                    participant={participant}
                    locked={bill.isExpired}
                    onClaimed={(result) => handleClaimed(participant.id, result)}
                  />
                </>
              ) : (
                <Notice tone="success" title="Tidak ada yang perlu dibayar">
                  Bagianmu habis tertutup diskon.
                </Notice>
              )}
            </ParticipantCard>
          ))}
        </section>
      </div>

      <p className="text-center text-[11px] leading-relaxed text-ink-soft">
        Uang ditransfer langsung ke Host. BagiStruk tidak menampung dana dan tidak memotong biaya.
      </p>

      <ReceiptSheet
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        preview={media.receiptImageUrl ? { url: media.receiptImageUrl } : null}
      />
    </div>
  );
}

interface ParticipantCardProps {
  participant: ParticipantView;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

function ParticipantCard({ participant, open, onToggle, children }: ParticipantCardProps) {
  const panelId = useId();
  return (
    <Card as="article" className="overflow-hidden">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex min-h-14 w-full items-center justify-between gap-3 p-3 text-left"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Avatar name={participant.name} color={participant.avatarColor} />
            <span className="min-w-0 space-y-1">
              <span className="block truncate text-sm font-extrabold">{participant.name}</span>
              <StatusBadge status={participant.status} host={participant.isHost} />
            </span>
          </span>
          <span className="shrink-0 text-right">
            <Money value={participant.finalTotal} className="block text-sm font-extrabold" />
            <span className="text-[11px] font-bold text-ink-soft">{open ? "Tutup" : "Lihat rincian"}</span>
          </span>
        </button>
      </h3>
      <div id={panelId} hidden={!open} className="space-y-3 border-t-2 border-dashed border-ink/30 p-3">
        {open && children}
      </div>
    </Card>
  );
}
