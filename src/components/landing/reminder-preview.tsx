"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/field";
import { REMINDER_TONES, buildReminderMessage, type ReminderTone } from "@/lib/wa-reminder";
import { DEMO_TITLE } from "./demo-bill";

interface ReminderPreviewProps {
  /** Rina's share in the example bill, worked out on the server by the split calculator. */
  amount: number;
}

/** The manage page's reminder text for each tone, so visitors can judge the wording before signing up. */
export function ReminderPreview({ amount }: ReminderPreviewProps) {
  const [tone, setTone] = useState<ReminderTone>("santai");
  const message = buildReminderMessage({
    tone,
    name: "Rina",
    title: DEMO_TITLE,
    amount,
    link: "…/b/makan-siang-tim",
  });

  return (
    <div className="grid items-start gap-6 md:grid-cols-2">
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-ink/80">
          Di halaman kelola, setiap teman yang belum bayar punya tombol <strong>Ingatkan via WA</strong>. Pesannya
          sudah berisi nama, nominal, dan link rincian. Kamu tinggal pilih nada yang pas dengan pertemananmu, dan nada
          favorit bisa disimpan di pengaturan akun.
        </p>
        <SegmentedControl legend="Nada pengingat" value={tone} options={[...REMINDER_TONES]} onChange={setTone} />
      </div>

      <figure className="rounded-2xl border-2 border-ink bg-muted p-4">
        <figcaption className="mb-2 text-[11px] font-extrabold uppercase text-ink-soft">Pesan untuk Rina</figcaption>
        <p
          aria-live="polite"
          className="max-w-md rounded-xl rounded-tl-sm border-2 border-ink bg-surface p-3 text-sm leading-relaxed tabular-nums shadow-hard-sm"
        >
          {message}
        </p>
      </figure>
    </div>
  );
}
