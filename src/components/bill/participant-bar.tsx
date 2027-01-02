"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/field";
import type { DraftParticipant } from "@/lib/bill-draft";

interface ParticipantBarProps {
  participants: DraftParticipant[];
  onAdd: (name: string, isHost: boolean) => void;
  onRemove: (id: string) => void;
}

/** Who joins the bill. Choosing what each person ate happens per menu, in the assign sheet. */
export function ParticipantBar({ participants, onAdd, onRemove }: ParticipantBarProps) {
  const [name, setName] = useState("");
  const [isMe, setIsMe] = useState(false);
  const inputId = useId();
  const headingId = useId();
  const host = participants.find((p) => p.isHost) ?? null;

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
              className="flex items-stretch overflow-hidden rounded-lg border-2 border-ink text-on-accent"
              style={{ backgroundColor: p.avatarColor }}
            >
              <span className="flex items-center gap-1.5 pl-3 pr-1 text-sm font-extrabold">
                {p.name}
                {p.isHost && (
                  <span className="rounded border border-ink bg-surface px-1 py-0.5 text-[10px] leading-none text-ink">
                    KAMU
                  </span>
                )}
              </span>
              <button
                type="button"
                aria-label={`Hapus ${p.name}`}
                onClick={() => onRemove(p.id)}
                className="flex min-h-11 w-11 items-center justify-center text-lg font-extrabold leading-none hover:bg-on-accent/10"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-ink-soft">
        {host
          ? `${host.name} (kamu) yang bayar: bagianmu ikut dihitung, tapi tidak ditagih. Hapus kalau kamu tidak ikut makan.`
          : "Kalau kamu ikut makan, tambahkan namamu dan centang “Ini saya”."}
      </p>

      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          onAdd(name, !host && isMe);
          setName("");
          setIsMe(false);
        }}
      >
        <div className="flex items-end gap-2">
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
        </div>
        {!host && (
          <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-bold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink">
            <input
              type="checkbox"
              checked={isMe}
              onChange={(event) => setIsMe(event.target.checked)}
              className="size-5 accent-ink"
            />
            Ini saya (yang bayar)
          </label>
        )}
      </form>
    </section>
  );
}
