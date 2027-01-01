"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/field";
import type { DraftParticipant } from "@/lib/bill-draft";

interface ParticipantBarProps {
  participants: DraftParticipant[];
  onAdd: (name: string) => void;
  onRemove: (id: string) => void;
}

/** Who joins the bill. Choosing what each person ate happens per menu, in the assign sheet. */
export function ParticipantBar({ participants, onAdd, onRemove }: ParticipantBarProps) {
  const [name, setName] = useState("");
  const inputId = useId();
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={headingId} className="text-sm font-extrabold">
          Yang ikut makan
        </h2>
        {participants.length > 0 && (
          <span className="font-mono text-xs font-bold text-ink-soft tabular-nums">{participants.length} orang</span>
        )}
      </div>

      {participants.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {participants.map((p) => (
            <li
              key={p.id}
              className="flex items-stretch overflow-hidden rounded-lg border-2 border-ink text-ink"
              style={{ backgroundColor: p.avatarColor }}
            >
              <span className="flex items-center pl-3 pr-1 text-sm font-extrabold">{p.name}</span>
              <button
                type="button"
                aria-label={`Hapus ${p.name}`}
                onClick={() => onRemove(p.id)}
                className="flex min-h-11 w-11 items-center justify-center text-lg font-extrabold leading-none hover:bg-ink/10"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          onAdd(name);
          setName("");
        }}
      >
        <div className="flex-1 space-y-1">
          <label htmlFor={inputId} className="block text-xs font-bold">
            Tambah nama teman
          </label>
          <input
            id={inputId}
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            placeholder="Misal: Rina"
            autoComplete="off"
            className={inputClasses}
          />
        </div>
        <Button type="submit" variant="success" disabled={!name.trim()}>
          + Orang
        </Button>
      </form>
    </section>
  );
}
