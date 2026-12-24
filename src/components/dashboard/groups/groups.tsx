"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { MAX_GROUPS, type SavedGroup } from "@/lib/saved-presets";
import { PageHeader } from "../page-header";
import { GroupCard } from "./group-card";
import { GroupForm } from "./group-form";

export function Groups({ groups }: { groups: SavedGroup[] }) {
  const router = useRouter();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [removed, setRemoved] = useState<ReadonlySet<string>>(() => new Set());
  const shown = groups.filter((group) => !removed.has(group.id));
  const full = shown.length >= MAX_GROUPS;

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Grup teman"
        description="Teman yang sering makan bareng. Di langkah 3, satu ketukan menambahkan semua anggotanya."
        action={
          !adding && (
            <Button variant="primary" disabled={full} onClick={() => setAdding(true)}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={3} />
              Buat grup
            </Button>
          )
        }
      />

      {full && !adding && (
        <p className="text-xs font-bold text-ink-soft">Sudah {MAX_GROUPS} grup. Hapus grup lama untuk membuat yang baru.</p>
      )}

      {adding && (
        <GroupForm
          onCancel={() => setAdding(false)}
          onSaved={(group) => {
            setAdding(false);
            toast(`Grup ${group.name} disimpan`);
            router.refresh();
          }}
        />
      )}

      {shown.length === 0 && !adding ? (
        <Card className="space-y-2 p-6 text-center">
          <h2 className="text-base font-extrabold">Belum ada grup</h2>
          <p className="mx-auto max-w-sm text-sm text-ink-soft">
            Simpan teman kantor, keluarga, atau anak kos sebagai grup supaya tidak mengetik nama satu per satu.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shown.map((group) => (
            <GroupCard
              key={group.id}
              group={group}
              onDeleted={(name) => {
                setRemoved((current) => new Set(current).add(group.id));
                toast(`Grup ${name} dihapus`);
                router.refresh();
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
