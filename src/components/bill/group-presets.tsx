"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { SavedGroup } from "@/lib/saved-presets";

interface GroupPresetsProps {
  groups: SavedGroup[];
  onPick: (group: SavedGroup) => void;
}

/** One tap adds a saved group's members as participants (step 3). */
export function GroupPresets({ groups, onPick }: GroupPresetsProps) {
  const usable = groups.filter((group) => group.members.length > 0);

  if (usable.length === 0) {
    return (
      <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-soft">
        <span>Sering patungan dengan orang yang sama? Cukup satu ketukan kalau</span>
        <Link href="/dashboard/groups" className="inline-flex min-h-11 items-center font-bold text-ink underline underline-offset-2">
          disimpan sebagai grup
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-bold">Tambah dari grup tersimpan</p>
      <div className="flex flex-wrap gap-1.5">
        {usable.map((group) => (
          <Button key={group.id} size="sm" variant="muted" onClick={() => onPick(group)}>
            + {group.name}
            <span className="font-mono tabular-nums text-ink-soft">({group.members.length})</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
