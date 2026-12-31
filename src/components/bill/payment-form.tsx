"use client";

import Link from "next/link";
import { useRef, useState, type Dispatch } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { Spinner } from "@/components/ui/spinner";
import type { DraftAction, DraftPayment } from "@/lib/bill-draft";
import { errorMessage } from "@/lib/client/api";
import { uploadImage } from "@/lib/client/endpoints";
import { compressImageWidthOnly } from "@/lib/client/image-compression";
import { decodeQrisImage } from "@/lib/client/qris-decode";
import {
  PAYMENT_PROVIDERS,
  describeQris,
  isMethodApplied,
  paymentPatchFor,
  type SavedPaymentMethod,
} from "@/lib/saved-presets";

type QrisActivity = { phase: "idle" } | { phase: "processing" } | { phase: "error"; message: string };

/** What this browser learned when the host uploaded the QRIS now in the draft. */
interface UploadedQris {
  payload: string | null;
  imageKey: string | null;
  previewUrl: string;
  summary: string;
  warning: string | null;
}

/**
 * The QRIS shown comes from the draft, so a QRIS picked from the saved list appears here too.
 * Details only this browser knows (the preview image) are kept while they match the draft.
 */
function QrisUploader({ payment, dispatch }: { payment: DraftPayment; dispatch: Dispatch<DraftAction> }) {
  const input = useRef<HTMLInputElement>(null);
  const [activity, setActivity] = useState<QrisActivity>({ phase: "idle" });
  const [uploaded, setUploaded] = useState<UploadedQris | null>(null);

  const hasQris = Boolean(payment.qrisPayload || payment.qrisImageKey);
  const local =
    uploaded && uploaded.payload === payment.qrisPayload && uploaded.imageKey === payment.qrisImageKey ? uploaded : null;
  const summary =
    local?.summary ??
    (payment.qrisPayload
      ? `QRIS tersimpan: ${describeQris(payment.qrisPayload) ?? "merchant tanpa nama"}. Teman akan melihat QR dengan nominal bagiannya.`
      : "QRIS sudah diunggah.");

  async function handleFile(file: File) {
    setActivity({ phase: "processing" });
    try {
      const decoded = await decodeQrisImage(file);
      if (decoded.ok && !decoded.info.isStatic) {
        setActivity({
          phase: "error",
          message: "Ini QRIS dinamis dengan nominal tetap. Unggah QRIS statis yang biasa kamu pakai menerima transfer.",
        });
        return;
      }

      const image = await compressImageWidthOnly(file, { quality: 0.92 });
      let imageKey: string | null = null;
      let uploadError: string | null = null;
      try {
        imageKey = await uploadImage(image.blob, "qris");
      } catch (error) {
        console.error("Upload gambar QRIS gagal.", error);
        uploadError = errorMessage(error);
      }

      if (!decoded.ok && !imageKey) {
        setActivity({ phase: "error", message: `${decoded.reason} ${uploadError ?? ""}`.trim() });
        return;
      }

      const payload = decoded.ok ? decoded.payload : null;
      dispatch({ type: "setPayment", patch: { qrisPayload: payload, qrisImageKey: imageKey } });
      setUploaded({
        payload,
        imageKey,
        previewUrl: URL.createObjectURL(image.blob),
        summary: decoded.ok
          ? `QRIS terbaca: ${decoded.info.merchantName ?? "merchant tanpa nama"}${decoded.info.merchantCity ? `, ${decoded.info.merchantCity}` : ""}. Teman akan melihat QR dengan nominal bagiannya.`
          : `${decoded.reason} Teman akan melihat gambar QRIS aslimu dan mengetik nominal sendiri.`,
        warning: decoded.ok && uploadError ? "Gambar QRIS tidak tersimpan, jadi QR akan dibuat ulang dari kodenya." : null,
      });
      setActivity({ phase: "idle" });
    } catch (error) {
      console.error("Memproses QRIS gagal.", error);
      setActivity({ phase: "error", message: errorMessage(error, "Gambar QRIS tidak bisa diproses.") });
    }
  }

  const remove = () => {
    dispatch({ type: "setPayment", patch: { qrisPayload: null, qrisImageKey: null } });
    setUploaded(null);
    setActivity({ phase: "idle" });
  };

  return (
    <div className="space-y-2 border-t-2 border-dashed border-ink/25 pt-3">
      <p className="text-xs font-bold">QRIS pribadi (opsional)</p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void handleFile(file);
        }}
      />

      {activity.phase === "processing" && (
        <p className="flex items-center gap-2 text-sm font-semibold" aria-live="polite">
          <Spinner /> Membaca kode QRIS dan menyimpan gambar...
        </p>
      )}

      {activity.phase === "idle" && !hasQris && (
        <Button size="sm" block onClick={() => input.current?.click()}>
          Unggah gambar QRIS
        </Button>
      )}

      {activity.phase === "idle" && hasQris && (
        <div className="space-y-2">
          <div className="flex items-start gap-3">
            {local && (
              <img
                src={local.previewUrl}
                width={80}
                height={80}
                alt="Pratinjau QRIS yang diunggah"
                className="size-20 shrink-0 rounded-lg border-2 border-ink object-contain"
              />
            )}
            <p className="text-xs leading-relaxed">{summary}</p>
          </div>
          {local?.warning && <p className="text-xs font-bold">{local.warning}</p>}
          <div className="flex gap-2">
            <Button size="sm" onClick={() => input.current?.click()}>
              Ganti QRIS
            </Button>
            <Button size="sm" variant="danger" onClick={remove}>
              Hapus QRIS
            </Button>
          </div>
        </div>
      )}

      {activity.phase === "error" && (
        <Notice
          tone="error"
          title="QRIS belum bisa dipakai"
          action={
            <>
              <Button size="sm" variant="dark" onClick={() => input.current?.click()}>
                Pilih gambar lain
              </Button>
              {hasQris && (
                <Button size="sm" onClick={() => setActivity({ phase: "idle" })}>
                  Pakai QRIS sebelumnya
                </Button>
              )}
            </>
          }
        >
          {activity.message}
        </Notice>
      )}
    </div>
  );
}

function SavedMethodPicker({
  saved,
  payment,
  dispatch,
}: {
  saved: SavedPaymentMethod[] | null;
  payment: DraftPayment;
  dispatch: Dispatch<DraftAction>;
}) {
  if (saved === null) return null;
  if (saved.length === 0) {
    return (
      <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-soft">
        <span>Form ini terisi otomatis lain kali kalau kamu</span>
        <Link href="/dashboard/payments" className="inline-flex min-h-11 items-center font-bold text-ink underline underline-offset-2">
          menyimpan rekening atau QRIS
        </Link>
      </p>
    );
  }
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-bold">Pakai yang tersimpan</p>
      <div className="flex flex-wrap gap-1.5">
        {saved.map((method) => {
          const applied = isMethodApplied(method, payment);
          return (
            <Button
              key={method.id}
              size="sm"
              variant={applied ? "dark" : "secondary"}
              aria-pressed={applied}
              onClick={() => dispatch({ type: "setPayment", patch: paymentPatchFor(method) })}
            >
              {method.type === "QRIS" ? `QRIS ${method.label}` : method.label}
              {method.accountNumber && (
                <span className="font-mono tabular-nums">··{method.accountNumber.replace(/\D/g, "").slice(-4)}</span>
              )}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

interface PaymentFormProps {
  payment: DraftPayment;
  dispatch: Dispatch<DraftAction>;
  /** The account's saved methods; null when they are unavailable. */
  saved: SavedPaymentMethod[] | null;
}

export function PaymentForm({ payment, dispatch, saved }: PaymentFormProps) {
  const set = (patch: Partial<DraftPayment>) => dispatch({ type: "setPayment", patch });

  return (
    <Card className="space-y-3 p-3">
      <div className="space-y-1">
        <h2 className="text-sm font-extrabold">Tujuan transfer kamu</h2>
        <p className="text-xs text-ink-soft">
          Teman transfer langsung ke sini. BagiStruk tidak menampung uang dan tidak memotong biaya.
        </p>
      </div>
      <SavedMethodPicker saved={saved} payment={payment} dispatch={dispatch} />
      <TextField
        label="Bank atau e-wallet"
        list="payment-methods"
        value={payment.methodLabel}
        maxLength={64}
        placeholder="Misal: BCA atau GoPay"
        onChange={(event) => set({ methodLabel: event.target.value })}
      />
      <datalist id="payment-methods">
        {PAYMENT_PROVIDERS.map((method) => (
          <option key={method} value={method} />
        ))}
      </datalist>
      <TextField
        label="Nomor rekening atau nomor HP e-wallet"
        inputMode="numeric"
        value={payment.accountNumber}
        maxLength={64}
        placeholder="Misal: 5410982311"
        onChange={(event) => set({ accountNumber: event.target.value })}
        inputClassName="font-mono tabular-nums"
      />
      <TextField
        label="Atas nama"
        value={payment.accountName}
        maxLength={120}
        autoComplete="name"
        placeholder="Nama sesuai rekening"
        onChange={(event) => set({ accountName: event.target.value })}
      />
      <QrisUploader payment={payment} dispatch={dispatch} />
    </Card>
  );
}
