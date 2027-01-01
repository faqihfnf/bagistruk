"use client";

import { useId, useState } from "react";
import { cn } from "./cn";

interface QtyStepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onValueChange: (value: number) => void;
  /** Names the item in the − and + button labels, e.g. "Es Teh". */
  itemName?: string;
  className?: string;
}

// Same look as inputClasses in ./field, but narrow: cn() does not resolve conflicting widths.
const inputClasses =
  "min-h-11 w-14 rounded-lg border-2 border-ink bg-surface px-1 py-2 text-center font-mono text-sm font-semibold text-ink tabular-nums focus:bg-canvas";

const stepClasses =
  "flex size-11 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-surface text-lg font-extrabold leading-none disabled:opacity-40";

/**
 * Qty input that may be empty while typing: clearing "1" and typing "3" gives 3, not 13.
 * A new value is committed as soon as it is within range; leaving the field empty or at 0
 * shows the last valid qty again. The − and + buttons cover the usual one-step change
 * without the keyboard.
 */
export function QtyStepper({ label, value, min, max, onValueChange, itemName, className }: QtyStepperProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? String(value);
  const subject = itemName?.trim() ? ` ${itemName.trim()}` : "";

  const commit = (next: number) => {
    const clamped = Math.min(Math.max(next, min), max);
    if (clamped !== value) onValueChange(clamped);
  };

  return (
    <div className={cn("space-y-1", className)}>
      <label htmlFor={id} className="block text-xs font-bold text-ink">
        {label}
      </label>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label={`Kurangi qty${subject}`}
          disabled={value <= min}
          onClick={() => commit(value - 1)}
          className={stepClasses}
        >
          <span aria-hidden="true">−</span>
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={String(max).length}
          value={shown}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, String(max).length);
            setDraft(digits);
            const parsed = Number.parseInt(digits, 10);
            if (parsed >= min) commit(parsed);
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          className={inputClasses}
        />
        <button
          type="button"
          aria-label={`Tambah qty${subject}`}
          disabled={value >= max}
          onClick={() => commit(value + 1)}
          className={stepClasses}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </div>
  );
}
