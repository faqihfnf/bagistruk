import { Check } from "lucide-react";
import { cn } from "@/components/ui/cn";
import type { HostStep } from "@/hooks/use-bill-draft";

const STEPS: { step: HostStep; label: string }[] = [
  { step: "upload", label: "Foto struk" },
  { step: "review", label: "Cek isi struk" },
  { step: "assign", label: "Bagi & terbitkan" },
];

/** Where the host is in the three steps. On phones only the current step keeps its label. */
export function StepHeader({ step }: { step: HostStep }) {
  const current = STEPS.findIndex((entry) => entry.step === step);
  return (
    <nav aria-label="Langkah membuat tagihan">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-extrabold">
        {STEPS.map((entry, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li key={entry.step} className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
              {index > 0 && <span aria-hidden="true" className="h-0.5 w-4 bg-ink/30 sm:w-6" />}
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-ink font-mono",
                  active ? "bg-ink text-canvas" : done ? "bg-paid" : "bg-surface text-ink-soft"
                )}
              >
                {done ? <Check aria-hidden="true" className="size-3.5" strokeWidth={3} /> : index + 1}
              </span>
              <span className={cn(active ? "inline" : "sr-only sm:not-sr-only", !active && "text-ink-soft")}>
                {entry.label}
                {done && <span className="sr-only"> (selesai)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
