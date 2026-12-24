"use client";

import { Building2, Copy, QrCode, Trash2, Wallet } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmActions } from "@/components/ui/confirm-actions";
import { useCopyWithToast } from "@/hooks/use-copy-with-toast";
import { errorMessage } from "@/lib/client/api";
import { deletePaymentMethod, makeDefaultPaymentMethod } from "@/lib/client/endpoints";
import { describeQris, type SavedPaymentMethod } from "@/lib/saved-presets";

const ICONS = { BANK: Building2, EWALLET: Wallet, QRIS: QrCode } as const;

interface PaymentMethodCardProps {
  method: SavedPaymentMethod;
  /** Called after the server confirmed the change, so the list can reload. */
  onChanged: (message: string) => void;
}

export function PaymentMethodCard({ method, onChanged }: PaymentMethodCardProps) {
  const copy = useCopyWithToast();
  const [busy, setBusy] = useState<"default" | "delete" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const Icon = ICONS[method.type];

  const run = async (action: "default" | "delete") => {
    setBusy(action);
    setError(null);
    try {
      if (action === "default") {
        await makeDefaultPaymentMethod(method.id);
        onChanged(`${method.label} jadi rekening utama`);
      } else {
        await deletePaymentMethod(method.id);
        onChanged(`${method.label} dihapus`);
      }
    } catch (cause) {
      setError(errorMessage(cause, "Perubahan gagal disimpan. Coba lagi."));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card as="article" aria-labelledby={`method-${method.id}`} className="space-y-3 p-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-muted"
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={`method-${method.id}`} className="break-words text-sm font-extrabold">
              {method.label}
            </h2>
            {method.isDefault && (
              <span className="rounded border border-ink bg-paid px-1.5 py-0.5 text-[10px] font-extrabold leading-none">
                UTAMA
              </span>
            )}
          </div>
          {method.type === "QRIS" ? (
            <p className="text-xs font-medium text-ink-soft">QRIS statis · {describeQris(method.qrisPayload) ?? "merchant tanpa nama"}</p>
          ) : (
            <>
              <p className="break-all font-mono text-sm font-bold tabular-nums">{method.accountNumber}</p>
              <p className="break-words text-xs font-medium text-ink-soft">a.n. {method.accountName}</p>
            </>
          )}
        </div>
      </div>

      {confirming ? (
        <ConfirmActions
          question={method.isDefault ? "Hapus rekening utama? Rekening tertua jadi utama." : "Hapus dari daftar tersimpan?"}
          confirmLabel="Ya, hapus"
          busyLabel="Menghapus..."
          busy={busy === "delete"}
          onConfirm={() => void run("delete")}
          onCancel={() => setConfirming(false)}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {!method.isDefault && (
            <Button size="sm" variant="muted" loading={busy === "default"} disabled={busy !== null} onClick={() => void run("default")}>
              Jadikan utama
            </Button>
          )}
          {method.accountNumber && (
            <Button size="sm" onClick={() => void copy(method.accountNumber ?? "", `Nomor ${method.label}`)}>
              <Copy aria-hidden="true" className="size-4" />
              Salin nomor
            </Button>
          )}
          <Button
            size="sm"
            aria-label={`Hapus ${method.label}`}
            className="ml-auto min-w-11"
            disabled={busy !== null}
            onClick={() => {
              setError(null);
              setConfirming(true);
            }}
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </Button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-bold text-red-800">
          {error}
        </p>
      )}
    </Card>
  );
}
