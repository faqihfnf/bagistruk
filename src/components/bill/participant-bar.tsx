"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { inputClasses } from "@/components/ui/field";
import { Money } from "@/components/ui/money";
import type { DraftParticipant } from "@/lib/bill-draft";

interface ParticipantBarProps {
  participants: DraftParticipant[];
  selectedId: string | null;
  selectedTotal: number | null;
  onSelect: (id: string) => void;
  onAdd: (name: string) => void;
  onRemove: (id: string) => void;
}

export function ParticipantBar({
  participants,
  selectedId,
  selectedTotal,
  onSelect,
  onAdd,
  onRemove,
}: ParticipantBarProps) {
  const [name, setName] = useState("");
  const inputId = useId();
  const selected = participants.find((p) => p.id === selectedId) ?? null;

  return (
    <>
      {/* Sticks under the 64px dashboard header; bleeds to the page edge until the desktop column layout. */}
      <div className="sticky top-16 z-10 -mx-4 space-y-2 border-b-2 border-dashed border-ink/30 bg-canvas px-4 pb-2.5 pt-3 md:-mx-6 md:px-6 lg:mx-0 lg:px-0">
        <p className="text-sm font-extrabold">Pilih orang, lalu ketuk menu yang dia pesan</p>

        {participants.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Peserta">
            {participants.map((p) => {
              const active = p.id === selectedId;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelect(p.id)}
                  className={cn(
                    "min-h-11 rounded-lg border-2 border-ink px-3 text-sm font-extrabold",
                    active ? "bg-ink text-canvas" : "text-ink shadow-hard-sm"
                  )}
                  style={active ? undefined : { backgroundColor: p.avatarColor }}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        )}

        {selected && (
          <div className="flex items-center justify-between gap-2 text-xs">
            <p>
              Bagian <span className="font-extrabold">{selected.name}</span> sejauh ini:{" "}
              <Money value={selectedTotal ?? 0} className="font-extrabold" />
            </p>
            <Button size="sm" variant="danger" onClick={() => onRemove(selected.id)}>
              Hapus {selected.name}
            </Button>
          </div>
        )}
      </div>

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
    </>
  );
}
