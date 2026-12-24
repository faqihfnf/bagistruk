"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TextField } from "@/components/ui/field";
import { errorMessage } from "@/lib/client/api";
import { createGroup } from "@/lib/client/endpoints";
import { MAX_GROUP_MEMBERS, parseMemberList, type SavedGroup } from "@/lib/saved-presets";

export function GroupForm({ onSaved, onCancel }: { onSaved: (group: SavedGroup) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [membersText, setMembersText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const members = parseMemberList(membersText);
  const tooMany = members.length > MAX_GROUP_MEMBERS;

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      onSaved(await createGroup({ name, members }));
    } catch (cause) {
      setError(errorMessage(cause, "Grup gagal disimpan. Coba lagi."));
      setSaving(false);
    }
  }

  return (
    <Card tone="muted" className="space-y-3 p-4">
      <h2 className="text-sm font-extrabold">Buat grup baru</h2>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="grid gap-3 md:grid-cols-2">
          <TextField
            label="Nama grup"
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            placeholder="Misal: Anak kos lantai 2"
          />
          <TextField
            label="Anggota (pisahkan dengan koma)"
            value={membersText}
            onChange={(e) => setMembersText(e.target.value)}
            placeholder="Rina, Dimas, Ayu"
            autoComplete="off"
            hint={members.length > 0 ? `${members.length} orang` : "Bisa ditambah nanti."}
            error={tooMany ? `Maksimal ${MAX_GROUP_MEMBERS} orang per grup.` : undefined}
          />
        </div>
        {error && (
          <p role="alert" className="text-xs font-bold text-red-800">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button disabled={saving} onClick={onCancel}>
            Batal
          </Button>
          <Button type="submit" variant="success" disabled={!name.trim() || tooMany} loading={saving} loadingLabel="Menyimpan...">
            Simpan grup
          </Button>
        </div>
      </form>
    </Card>
  );
}
