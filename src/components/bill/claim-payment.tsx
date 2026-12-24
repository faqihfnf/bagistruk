"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { ParticipantView, PaymentStatus } from "@/lib/bill-view";
import { errorMessage } from "@/lib/client/api";
import { claimPayment, uploadImage } from "@/lib/client/endpoints";
import { compressImageWidthOnly } from "@/lib/client/image-compression";
import { formatDateTime } from "@/lib/format-date";

type Phase = "idle" | "uploading" | "saving";

interface ClaimFailure {
  message: string;
  /** Upload failures can still be sent without proof; a failed claim cannot be skipped. */
  duringUpload: boolean;
}

interface ClaimPaymentProps {
  slug: string;
  participant: ParticipantView;
  locked: boolean;
  onClaimed: (result: { status: PaymentStatus; hasProof: boolean }) => void;
}

export function ClaimPayment({ slug, participant, locked, onClaimed }: ClaimPaymentProps) {
  const input = useRef<HTMLInputElement>(null);
  const [proof, setProof] = useState<File | null>(null);
  const [uploadedKey, setUploadedKey] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [failure, setFailure] = useState<ClaimFailure | null>(null);

  if (participant.status === "PAID") {
    return (
      <Notice tone="success" title="Lunas">
        Host sudah mengonfirmasi pembayaranmu
        {participant.paidAt ? ` pada ${formatDateTime(participant.paidAt)}` : ""}. Terima kasih!
      </Notice>
    );
  }

  if (locked) {
    return (
      <Notice tone="warning" title="Tagihan sudah kedaluwarsa">
        Status pembayaran tidak bisa diubah lagi. Kabari Host langsung kalau kamu sudah transfer.
      </Notice>
    );
  }

  const pending = participant.status === "PENDING";
  // Someone already marked as waiting only needs this form to attach a missing proof.
  if (pending && participant.hasProof) {
    return (
      <Notice tone="warning" title="Menunggu konfirmasi Host">
        Bukti transfermu sudah terkirim. Host akan mengecek mutasi lalu menandai lunas.
      </Notice>
    );
  }

  const choose = (file: File | undefined) => {
    setFailure(null);
    setUploadedKey(null);
    setProof(file ?? null);
  };

  const submit = async (withProof: boolean) => {
    setFailure(null);
    let key = withProof ? uploadedKey : null;

    if (withProof && proof && !key) {
      setPhase("uploading");
      try {
        const compressed = await compressImageWidthOnly(proof);
        key = await uploadImage(compressed.blob, "proof");
        setUploadedKey(key);
      } catch (error) {
        setPhase("idle");
        setFailure({ message: errorMessage(error, "Bukti transfer gagal diunggah."), duringUpload: true });
        return;
      }
    }

    setPhase("saving");
    try {
      const result = await claimPayment(slug, participant.id, key);
      setPhase("idle");
      setProof(null);
      setUploadedKey(null);
      onClaimed(result);
    } catch (error) {
      setPhase("idle");
      setFailure({ message: errorMessage(error, "Status gagal disimpan."), duringUpload: false });
    }
  };

  const busy = phase !== "idle";

  return (
    <div className="space-y-3">
      {pending && (
        <Notice tone="warning" title="Menunggu konfirmasi Host">
          Kamu sudah menandai bagian ini dibayar. Lampirkan bukti transfer supaya Host lebih cepat mengecek.
        </Notice>
      )}

      <div className="space-y-2 rounded-xl border-2 border-dashed border-ink/40 p-3">
        <p className="text-xs font-bold">Bukti transfer {pending ? "" : "(opsional)"}</p>
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            choose(file);
          }}
        />
        {proof ? (
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-xs">{proof.name}</p>
            <Button size="sm" variant="muted" disabled={busy} onClick={() => choose(undefined)}>
              Hapus
            </Button>
          </div>
        ) : (
          <Button size="sm" block disabled={busy} onClick={() => input.current?.click()}>
            Pilih foto bukti transfer
          </Button>
        )}
      </div>

      {failure && (
        <Notice
          tone="error"
          title={failure.duringUpload ? "Bukti transfer gagal diunggah" : "Status gagal disimpan"}
          action={
            <>
              <Button size="sm" onClick={() => void submit(true)}>
                Coba lagi
              </Button>
              {failure.duringUpload && (
                <Button size="sm" variant="muted" onClick={() => void submit(false)}>
                  Kirim tanpa bukti
                </Button>
              )}
            </>
          }
        >
          {failure.message}
        </Notice>
      )}

      <Button
        variant="primary"
        block
        loading={busy}
        loadingLabel={phase === "uploading" ? "Mengunggah bukti..." : "Menyimpan..."}
        disabled={pending && !proof}
        onClick={() => void submit(true)}
      >
        {pending ? "Kirim bukti transfer" : "Saya Sudah Bayar"}
      </Button>
    </div>
  );
}
