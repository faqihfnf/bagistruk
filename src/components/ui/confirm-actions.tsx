"use client";

import { Button } from "./button";

interface ConfirmActionsProps {
  question: string;
  confirmLabel: string;
  busyLabel: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Inline "are you sure?" row that replaces a delete button, so a stray tap never deletes. */
export function ConfirmActions({ question, confirmLabel, busyLabel, busy, onConfirm, onCancel }: ConfirmActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="w-full text-xs font-extrabold md:w-auto">{question}</p>
      <Button size="sm" variant="danger" loading={busy} loadingLabel={busyLabel} onClick={onConfirm}>
        {confirmLabel}
      </Button>
      <Button size="sm" disabled={busy} onClick={onCancel}>
        Batal
      </Button>
    </div>
  );
}
