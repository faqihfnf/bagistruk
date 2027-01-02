"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Money } from "@/components/ui/money";
import type { ParticipantView, PaymentStatus } from "@/lib/bill-view";
import { formatDateTime } from "@/lib/format-date";
import { StatusBadge } from "../status-badge";

interface ManageParticipantProps {
  participant: ParticipantView;
  reminderUrl: string;
  /** Resolves to an error message, or null on success. */
  onSetStatus: (status: PaymentStatus) => Promise<string | null>;
  onShowProof: () => void;
}

export function ManageParticipant({ participant, reminderUrl, onSetStatus, onShowProof }: ManageParticipantProps) {
  const [saving, setSaving] = useState<PaymentStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const change = async (status: PaymentStatus) => {
    setSaving(status);
    setError(null);
    setError(await onSetStatus(status));
    setSaving(null);
  };

  return (
    <Card as="article" className="space-y-3 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={participant.name} color={participant.avatarColor} />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold">{participant.name}</p>
            <Money value={participant.finalTotal} className="text-sm font-bold" />
          </div>
        </div>
        <StatusBadge status={participant.status} host={participant.isHost} className="mt-1" />
      </div>

      {participant.isHost ? (
        <p className="text-xs text-ink-soft">Bagianmu sendiri. Ikut dihitung supaya total pas, tapi tidak ditagih.</p>
      ) : (
        <ParticipantActions
          participant={participant}
          reminderUrl={reminderUrl}
          saving={saving}
          error={error}
          onChange={(next) => void change(next)}
          onShowProof={onShowProof}
        />
      )}
    </Card>
  );
}

interface ParticipantActionsProps {
  participant: ParticipantView;
  reminderUrl: string;
  saving: PaymentStatus | null;
  error: string | null;
  onChange: (status: PaymentStatus) => void;
  onShowProof: () => void;
}

function ParticipantActions({ participant, reminderUrl, saving, error, onChange, onShowProof }: ParticipantActionsProps) {
  const { status } = participant;
  return (
    <>
      {status === "PENDING" && (
        <p className="text-xs leading-relaxed">
          Sudah menandai bayar{participant.hasProof ? " dan melampirkan bukti" : " tanpa bukti"}. Cek mutasi
          rekeningmu dulu.
        </p>
      )}
      {status === "PAID" && participant.paidAt && (
        <p className="text-xs text-ink-soft">Dikonfirmasi {formatDateTime(participant.paidAt)}</p>
      )}
      {error && (
        <p role="alert" className="rounded-lg border-2 border-ink bg-unpaid px-2.5 py-2 text-xs font-bold">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {participant.hasProof && (
          <Button size="sm" onClick={onShowProof}>
            Lihat bukti
          </Button>
        )}
        {status !== "PAID" && (
          <Button
            size="sm"
            variant="success"
            loading={saving === "PAID"}
            disabled={saving !== null}
            onClick={() => onChange("PAID")}
          >
            Tandai Lunas
          </Button>
        )}
        {status === "PENDING" && (
          <Button
            size="sm"
            variant="muted"
            loading={saving === "UNPAID"}
            disabled={saving !== null}
            onClick={() => onChange("UNPAID")}
          >
            Belum masuk
          </Button>
        )}
        {status === "PAID" && (
          <Button
            size="sm"
            variant="muted"
            loading={saving === "UNPAID"}
            disabled={saving !== null}
            onClick={() => onChange("UNPAID")}
          >
            Batalkan lunas
          </Button>
        )}
        {status === "UNPAID" && (
          <a
            href={reminderUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses({ size: "sm", variant: "warning" })}
          >
            Ingatkan via WA
          </a>
        )}
      </div>
    </>
  );
}
