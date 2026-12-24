"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SegmentedControl, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { Spinner } from "@/components/ui/spinner";
import { errorMessage } from "@/lib/client/api";
import { savePaymentMethod, type NewPaymentMethod } from "@/lib/client/endpoints";
import { decodeQrisImage } from "@/lib/client/qris-decode";
import {
  PAYMENT_METHOD_TYPES,
  PAYMENT_PROVIDERS,
  describeQris,
  type PaymentMethodType,
  type SavedPaymentMethod,
} from "@/lib/saved-presets";

type QrisRead =
  | { phase: "idle" }
  | { phase: "reading" }
  | { phase: "ready"; payload: string }
  | { phase: "error"; message: string };

interface PaymentMethodFormProps {
  /** The first method saved always becomes the default, so the checkbox is moot then. */
  isFirst: boolean;
  onSaved: (method: SavedPaymentMethod) => void;
  onCancel: () => void;
}

export function PaymentMethodForm({ isFirst, onSaved, onCancel }: PaymentMethodFormProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const providersId = useId();
  const [type, setType] = useState<PaymentMethodType>("BANK");
  const [label, setLabel] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [makeDefault, setMakeDefault] = useState(false);
  const [qris, setQris] = useState<QrisRead>({ phase: "idle" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isQris = type === "QRIS";
  const complete = isQris
    ? qris.phase === "ready" && label.trim() !== ""
    : [label, accountNumber, accountName].every((value) => value.trim() !== "");

  async function readQris(file: File) {
    setQris({ phase: "reading" });
    try {
      const decoded = await decodeQrisImage(file);
      if (!decoded.ok) {
        setQris({ phase: "error", message: `${decoded.reason} Coba screenshot QRIS yang lebih jelas.` });
        return;
      }
      if (!decoded.info.isStatic) {
        setQris({
          phase: "error",
          message: "Ini QRIS dinamis dengan nominal tetap. Pakai QRIS statis yang biasa kamu pakai menerima transfer.",
        });
        return;
      }
      setQris({ phase: "ready", payload: decoded.payload });
      setLabel((current) => current || (decoded.info.merchantName ?? "QRIS").slice(0, 64));
    } catch (cause) {
      console.error("Membaca QRIS gagal.", cause);
      setQris({ phase: "error", message: errorMessage(cause, "Gambar QRIS tidak bisa dibaca.") });
    }
  }

  async function submit() {
    const input: NewPaymentMethod | null = isQris
      ? qris.phase === "ready"
        ? { type: "QRIS", label, qrisPayload: qris.payload, isDefault: makeDefault }
        : null
      : { type, label, accountNumber, accountName, isDefault: makeDefault };
    if (!input) return;

    setSaving(true);
    setError(null);
    try {
      onSaved(await savePaymentMethod(input));
    } catch (cause) {
      setError(errorMessage(cause, "Rekening gagal disimpan. Coba lagi."));
      setSaving(false);
    }
  }

  return (
    <Card tone="muted" className="space-y-3 p-4">
      <h2 className="text-sm font-extrabold">Tambah tujuan transfer</h2>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <SegmentedControl
          legend="Jenis"
          value={type}
          options={PAYMENT_METHOD_TYPES}
          onChange={(next) => {
            setType(next);
            setError(null);
          }}
        />

        {isQris ? (
          <div className="space-y-2">
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void readQris(file);
              }}
            />
            {qris.phase === "reading" ? (
              <p className="flex items-center gap-2 text-sm font-semibold" aria-live="polite">
                <Spinner /> Membaca kode QRIS...
              </p>
            ) : (
              <Button size="sm" block onClick={() => fileInput.current?.click()}>
                {qris.phase === "ready" ? "Ganti gambar QRIS" : "Pilih screenshot QRIS"}
              </Button>
            )}
            {qris.phase === "ready" && (
              <p className="text-xs leading-relaxed">
                QRIS terbaca: <span className="font-extrabold">{describeQris(qris.payload) ?? "merchant tanpa nama"}</span>.
                Hanya kodenya yang disimpan, bukan gambarnya.
              </p>
            )}
            {qris.phase === "error" && (
              <Notice tone="error" title="QRIS belum bisa disimpan">
                {qris.message}
              </Notice>
            )}
            <TextField label="Nama QRIS" value={label} maxLength={64} onChange={(e) => setLabel(e.target.value)} placeholder="Misal: QRIS Warung" />
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            <TextField
              label={type === "BANK" ? "Nama bank" : "Nama e-wallet"}
              list={providersId}
              value={label}
              maxLength={64}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={type === "BANK" ? "Misal: BCA" : "Misal: GoPay"}
            />
            <datalist id={providersId}>
              {PAYMENT_PROVIDERS.map((provider) => (
                <option key={provider} value={provider} />
              ))}
            </datalist>
            <TextField
              label={type === "BANK" ? "Nomor rekening" : "Nomor HP"}
              inputMode="numeric"
              value={accountNumber}
              maxLength={64}
              onChange={(e) => setAccountNumber(e.target.value)}
              inputClassName="font-mono tabular-nums"
            />
            <TextField
              label="Atas nama"
              value={accountName}
              maxLength={120}
              autoComplete="name"
              onChange={(e) => setAccountName(e.target.value)}
            />
          </div>
        )}

        {!isFirst && (
          <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={makeDefault}
              onChange={(e) => setMakeDefault(e.target.checked)}
              className="size-5 accent-ink"
            />
            Jadikan rekening utama
          </label>
        )}

        {error && (
          <p role="alert" className="text-xs font-bold text-red-800">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <Button disabled={saving} onClick={onCancel}>
            Batal
          </Button>
          <Button type="submit" variant="success" disabled={!complete} loading={saving} loadingLabel="Menyimpan...">
            Simpan
          </Button>
        </div>
      </form>
    </Card>
  );
}
