"use client";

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

const PAYMENT_METHODS = [
  "BCA",
  "BRI",
  "BNI",
  "Mandiri",
  "BSI",
  "CIMB Niaga",
  "Bank Jago",
  "SeaBank",
  "GoPay",
  "OVO",
  "DANA",
  "ShopeePay",
];

type QrisState =
  | { phase: "idle" }
  | { phase: "processing" }
  | { phase: "ready"; previewUrl: string | null; summary: string; warning: string | null }
  | { phase: "error"; message: string };

function QrisUploader({ payment, dispatch }: { payment: DraftPayment; dispatch: Dispatch<DraftAction> }) {
  const input = useRef<HTMLInputElement>(null);
  const hasSavedQris = Boolean(payment.qrisPayload || payment.qrisImageKey);
  const [state, setState] = useState<QrisState>(
    hasSavedQris
      ? { phase: "ready", previewUrl: null, summary: "QRIS sudah diunggah.", warning: null }
      : { phase: "idle" }
  );

  async function handleFile(file: File) {
    setState({ phase: "processing" });
    try {
      const decoded = await decodeQrisImage(file);
      if (decoded.ok && !decoded.info.isStatic) {
        setState({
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
        setState({ phase: "error", message: `${decoded.reason} ${uploadError ?? ""}`.trim() });
        return;
      }

      dispatch({
        type: "setPayment",
        patch: { qrisPayload: decoded.ok ? decoded.payload : null, qrisImageKey: imageKey },
      });
      setState({
        phase: "ready",
        previewUrl: URL.createObjectURL(image.blob),
        summary: decoded.ok
          ? `QRIS terbaca: ${decoded.info.merchantName ?? "merchant tanpa nama"}${decoded.info.merchantCity ? `, ${decoded.info.merchantCity}` : ""}. Teman akan melihat QR dengan nominal bagiannya.`
          : `${decoded.reason} Teman akan melihat gambar QRIS aslimu dan mengetik nominal sendiri.`,
        warning: decoded.ok && uploadError ? "Gambar QRIS tidak tersimpan, jadi QR akan dibuat ulang dari kodenya." : null,
      });
    } catch (error) {
      console.error("Memproses QRIS gagal.", error);
      setState({ phase: "error", message: errorMessage(error, "Gambar QRIS tidak bisa diproses.") });
    }
  }

  const remove = () => {
    dispatch({ type: "setPayment", patch: { qrisPayload: null, qrisImageKey: null } });
    setState({ phase: "idle" });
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

      {state.phase === "idle" && (
        <Button size="sm" block onClick={() => input.current?.click()}>
          Unggah gambar QRIS
        </Button>
      )}

      {state.phase === "processing" && (
        <p className="flex items-center gap-2 text-sm font-semibold" aria-live="polite">
          <Spinner /> Membaca kode QRIS dan menyimpan gambar...
        </p>
      )}

      {state.phase === "ready" && (
        <div className="space-y-2">
          <div className="flex items-start gap-3">
            {state.previewUrl && (
              <img
                src={state.previewUrl}
                width={80}
                height={80}
                alt="Pratinjau QRIS yang diunggah"
                className="size-20 shrink-0 rounded-lg border-2 border-ink object-contain"
              />
            )}
            <p className="text-xs leading-relaxed">{state.summary}</p>
          </div>
          {state.warning && <p className="text-xs font-bold">{state.warning}</p>}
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

      {state.phase === "error" && (
        <Notice
          tone="error"
          title="QRIS belum bisa dipakai"
          action={
            <Button size="sm" variant="dark" onClick={() => input.current?.click()}>
              Pilih gambar lain
            </Button>
          }
        >
          {state.message}
        </Notice>
      )}
    </div>
  );
}

export function PaymentForm({ payment, dispatch }: { payment: DraftPayment; dispatch: Dispatch<DraftAction> }) {
  const set = (patch: Partial<DraftPayment>) => dispatch({ type: "setPayment", patch });

  return (
    <Card className="space-y-3 p-3">
      <div className="space-y-1">
        <h2 className="text-sm font-extrabold">Tujuan transfer kamu</h2>
        <p className="text-xs text-ink-soft">
          Teman transfer langsung ke sini. BagiStruk tidak menampung uang dan tidak memotong biaya.
        </p>
      </div>
      <TextField
        label="Bank atau e-wallet"
        list="payment-methods"
        value={payment.methodLabel}
        maxLength={64}
        placeholder="Misal: BCA atau GoPay"
        onChange={(event) => set({ methodLabel: event.target.value })}
      />
      <datalist id="payment-methods">
        {PAYMENT_METHODS.map((method) => (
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
