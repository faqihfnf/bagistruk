"use client";

import { TriangleAlert } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/ui/money";
import { accountNumberWarning } from "@/lib/account-format";
import type { DraftPayment } from "@/lib/bill-draft";
import { describeQris } from "@/lib/saved-presets";

interface PublishConfirmProps {
  open: boolean;
  payment: DraftPayment;
  /** What the friends owe in total, the host's own share left out. */
  owed: number;
  friendCount: number;
  publishing: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Last look at the transfer destination: it cannot be changed once the link is out, and a wrong
 * digit sends every friend's money to a stranger.
 */
export function PublishConfirm({ open, payment, owed, friendCount, publishing, onConfirm, onClose }: PublishConfirmProps) {
  const hasAccount = Boolean(payment.accountNumber.trim());
  const hasQris = Boolean(payment.qrisPayload || payment.qrisImageKey);
  const qrisName = describeQris(payment.qrisPayload);
  const warning = hasAccount ? accountNumberWarning(payment.methodLabel, payment.accountNumber) : null;

  return (
    <BottomSheet open={open} onClose={publishing ? () => undefined : onClose} title="Cek tujuan transfer" width="narrow">
      <div className="space-y-3">
        <p className="text-sm">
          Teman akan transfer ke sini. Setelah link terbit, tujuan transfer tidak bisa diubah.
        </p>

        <dl className="space-y-2 rounded-xl border-2 border-ink bg-muted p-3">
          {hasAccount && (
            <>
              <div>
                <dt className="text-xs font-bold text-ink-soft">{payment.methodLabel.trim()}</dt>
                <dd className="break-all font-mono text-lg font-extrabold tabular-nums">{payment.accountNumber.trim()}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-ink-soft">Atas nama</dt>
                <dd className="text-sm font-extrabold">{payment.accountName.trim()}</dd>
              </div>
            </>
          )}
          {hasQris && (
            <div>
              <dt className="text-xs font-bold text-ink-soft">QRIS</dt>
              <dd className="text-sm font-extrabold">{qrisName ?? "Gambar QRIS terlampir"}</dd>
            </div>
          )}
        </dl>

        {warning && (
          <p className="flex items-start gap-2 rounded-xl border-2 border-ink bg-pending-soft px-3 py-2 text-xs font-bold">
            <TriangleAlert aria-hidden="true" className="mt-px size-4 shrink-0" />
            {warning}
          </p>
        )}

        <p className="text-sm">
          Kamu akan menagih <Money value={owed} className="font-extrabold" /> dari {friendCount} teman.
        </p>

        <div className="space-y-2">
          <Button
            variant="primary"
            block
            loading={publishing}
            loadingLabel="Menerbitkan link..."
            onClick={onConfirm}
          >
            Ya, terbitkan link
          </Button>
          <Button variant="muted" block disabled={publishing} onClick={onClose}>
            Ubah dulu
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}
