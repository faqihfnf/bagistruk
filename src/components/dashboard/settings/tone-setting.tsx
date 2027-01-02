"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/client/api";
import { updateReminderTone } from "@/lib/client/endpoints";
import { REMINDER_TONES, type ReminderTone } from "@/lib/wa-reminder";

const OPTIONS = [...REMINDER_TONES];

export function ToneSetting({ initial }: { initial: ReminderTone }) {
  const toast = useToast();
  const [tone, setTone] = useState(initial);
  const [saving, setSaving] = useState(false);

  const change = async (next: ReminderTone) => {
    const previous = tone;
    setTone(next);
    setSaving(true);
    try {
      await updateReminderTone(next);
      toast(`Nada pengingat diubah ke ${OPTIONS.find((option) => option.value === next)?.label ?? next}`);
    } catch (cause) {
      setTone(previous);
      toast(errorMessage(cause, "Nada pengingat gagal disimpan. Coba lagi."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="space-y-3 p-4">
      <div>
        <h2 className="flex items-center gap-2 text-sm font-extrabold">
          Nada bawaan pengingat WhatsApp
          {saving && (
            <span role="status" className="animate-pulse text-xs font-bold text-ink-soft motion-reduce:animate-none">
              Menyimpan...
            </span>
          )}
        </h2>
        <p className="text-xs text-ink-soft">
          Dipakai otomatis untuk tombol pengingat di halaman kelola tagihan. Tetap bisa diganti per tagihan.
        </p>
      </div>
      <SegmentedControl legend="Nada bawaan" hideLegend value={tone} options={OPTIONS} onChange={(next) => void change(next)} />
    </Card>
  );
}
