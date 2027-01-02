"use client";

import { Trash2, X } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmActions } from "@/components/ui/confirm-actions";
import { inputClasses } from "@/components/ui/field";
import { AVATAR_COLORS } from "@/lib/bill-draft";
import { errorMessage } from "@/lib/client/api";
import { deleteGroup, updateGroup } from "@/lib/client/endpoints";
import { MAX_GROUP_MEMBERS, parseMemberList, uniqueNames, type SavedGroup } from "@/lib/saved-presets";

interface GroupCardProps {
  group: SavedGroup;
  onDeleted: (name: string) => void;
}

/** Holds its own copy of the group: each change returns the saved group, which replaces it. */
export function GroupCard({ group: initial, onDeleted }: GroupCardProps) {
  const inputId = useId();
  const [group, setGroup] = useState(initial);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveMembers = async (members: string[]) => {
    setSaving(true);
    setError(null);
    try {
      setGroup(await updateGroup(group.id, { members }));
      return true;
    } catch (cause) {
      setError(errorMessage(cause, "Anggota gagal disimpan. Coba lagi."));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const addMembers = async () => {
    const next = uniqueNames([...group.members, ...parseMemberList(draft)]);
    if (next.length > MAX_GROUP_MEMBERS) {
      setError(`Maksimal ${MAX_GROUP_MEMBERS} orang per grup.`);
      return;
    }
    if (await saveMembers(next)) setDraft("");
  };

  const remove = async () => {
    setSaving(true);
    setError(null);
    try {
      await deleteGroup(group.id);
      onDeleted(group.name);
    } catch (cause) {
      setError(errorMessage(cause, "Grup gagal dihapus. Coba lagi."));
      setSaving(false);
    }
  };

  return (
    <Card as="article" aria-labelledby={`group-${group.id}`} className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <h2 id={`group-${group.id}`} className="break-words text-base font-extrabold">
          {group.name}
        </h2>
        <span className="shrink-0 rounded border border-ink bg-muted px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums">
          {group.members.length} orang
        </span>
      </div>

      {group.members.length === 0 ? (
        <p className="text-xs text-ink-soft">Belum ada anggota. Tambahkan nama di bawah.</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5" aria-label={`Anggota ${group.name}`}>
          {group.members.map((member, index) => (
            <li
              key={member}
              className="inline-flex min-h-11 items-center rounded-lg border-2 border-ink pl-3 text-sm font-extrabold text-on-accent"
              style={{ backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
            >
              {member}
              <button
                type="button"
                aria-label={`Keluarkan ${member} dari grup`}
                disabled={saving}
                onClick={() => void saveMembers(group.members.filter((name) => name !== member))}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-r-md"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="flex items-end gap-2 border-t-2 border-dashed border-ink/25 pt-3"
        onSubmit={(event) => {
          event.preventDefault();
          void addMembers();
        }}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <label htmlFor={inputId} className="block text-xs font-bold">
            Tambah anggota
          </label>
          <input
            id={inputId}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Nama, pisahkan dengan koma"
            autoComplete="off"
            className={inputClasses}
          />
        </div>
        <Button type="submit" variant="warning" disabled={!draft.trim() || saving}>
          + Tambah
        </Button>
      </form>

      {error && (
        <p role="alert" className="text-xs font-bold text-danger">
          {error}
        </p>
      )}

      {confirming ? (
        <ConfirmActions
          question={`Hapus grup ${group.name}?`}
          confirmLabel="Ya, hapus"
          busyLabel="Menghapus..."
          busy={saving}
          onConfirm={() => void remove()}
          onCancel={() => setConfirming(false)}
        />
      ) : (
        <Button size="sm" variant="muted" className="self-start" disabled={saving} onClick={() => setConfirming(true)}>
          <Trash2 aria-hidden="true" className="size-4" />
          Hapus grup
        </Button>
      )}
    </Card>
  );
}
