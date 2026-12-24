"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/ui/money";
import { useCopyWithToast } from "@/hooks/use-copy-with-toast";
import type { BillView } from "@/lib/bill-view";
import { digitsOnly, formatRupiah } from "@/lib/money";
import { QrisFormatError, toDynamicQris } from "@/lib/qris";
import { QrImage } from "./qr-image";

interface TransferCardProps {
  payment: BillView["payment"];
  amount: number;
  qrisImageUrl: string | null;
}

export function TransferCard({ payment, amount, qrisImageUrl }: TransferCardProps) {
  const copy = useCopyWithToast();
  const accountDigits = payment.accountNumber ? digitsOnly(payment.accountNumber) : "";

  return (
    <div className="space-y-3 rounded-xl border-2 border-ink bg-muted p-3">
      <p className="text-xs font-extrabold uppercase">Tujuan transfer</p>

      {payment.accountNumber && (
        <div className="min-w-0">
          <p className="text-sm font-extrabold">{payment.methodLabel ?? "Rekening"}</p>
          <p className="break-all font-mono text-base font-bold tabular-nums">{payment.accountNumber}</p>
          {payment.accountName && <p className="text-xs text-ink-soft">a.n. {payment.accountName}</p>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {accountDigits && (
          <Button size="sm" onClick={() => void copy(accountDigits, "Nomor rekening")}>
            Salin No. Rek
          </Button>
        )}
        <Button
          size="sm"
          className={accountDigits ? undefined : "col-span-2"}
          onClick={() => void copy(String(amount), `Nominal ${formatRupiah(amount)}`)}
        >
          Salin Nominal
        </Button>
      </div>

      {payment.qrisPayload && (
        <QrisPanel payload={payment.qrisPayload} amount={amount} imageUrl={qrisImageUrl} />
      )}
    </div>
  );
}

type DynamicResult = { ok: true; payload: string } | { ok: false; reason: string };

function QrisPanel({ payload, amount, imageUrl }: { payload: string; amount: number; imageUrl: string | null }) {
  const [showOriginal, setShowOriginal] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const dynamic = useMemo((): DynamicResult => {
    try {
      return { ok: true, payload: toDynamicQris(payload, amount) };
    } catch (error) {
      if (error instanceof QrisFormatError) return { ok: false, reason: error.message };
      throw error;
    }
  }, [payload, amount]);

  const original = !dynamic.ok || showOriginal;

  return (
    <div className="space-y-2.5 border-t-2 border-dashed border-ink/30 pt-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold">{original ? "QRIS asli" : "QRIS dengan nominal"}</p>
        {dynamic.ok && (
          <Button size="sm" aria-pressed={showOriginal} onClick={() => setShowOriginal((value) => !value)}>
            {showOriginal ? "Pakai QRIS bernominal" : "Tampilkan QRIS Asli"}
          </Button>
        )}
      </div>

      {original ? (
        <>
          {imageUrl && !imageFailed ? (
            <img
              src={imageUrl}
              alt="QRIS asli dari Host"
              onError={() => setImageFailed(true)}
              className="mx-auto h-auto w-full max-w-56 rounded-lg border-2 border-ink bg-surface"
            />
          ) : (
            <QrImage text={payload} alt="QRIS asli dari Host, tanpa nominal" />
          )}
          <p className="text-xs leading-relaxed">
            QRIS ini belum berisi nominal. Ketik <Money value={amount} className="font-extrabold" /> saat
            membayar.
          </p>
          {!dynamic.ok && (
            <p className="text-xs text-ink-soft">Nominal tidak bisa diisi otomatis: {dynamic.reason}</p>
          )}
        </>
      ) : (
        <>
          <QrImage text={dynamic.payload} alt={`QRIS dengan nominal ${formatRupiah(amount)}`} />
          <p className="text-xs leading-relaxed">
            Nominal <Money value={amount} className="font-extrabold" /> sudah terisi. Kalau aplikasi
            pembayaranmu menolak kode ini, buka QRIS asli lalu ketik nominalnya sendiri.
          </p>
        </>
      )}

      <p className="text-[11px] leading-relaxed text-ink-soft">
        Membuka dari HP yang sama? Tekan lama gambar QR untuk menyimpannya, lalu pilih gambar itu dari menu
        scan di aplikasi pembayaranmu.
      </p>
    </div>
  );
}
