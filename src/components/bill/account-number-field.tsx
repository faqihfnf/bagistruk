"use client";

import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { TextField } from "@/components/ui/field";
import { accountNumberWarning } from "@/lib/account-format";

interface AccountNumberFieldProps {
  label: string;
  methodLabel: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
}

/**
 * Account number with a typo warning for the chosen bank or e-wallet. The warning waits until
 * the field is left, so a half-typed number is not flagged, and it never blocks saving.
 */
export function AccountNumberField({ label, methodLabel, value, onValueChange, placeholder }: AccountNumberFieldProps) {
  const [editing, setEditing] = useState(false);
  const warning = editing ? null : accountNumberWarning(methodLabel, value);

  return (
    <TextField
      label={label}
      inputMode="numeric"
      value={value}
      maxLength={64}
      placeholder={placeholder}
      onFocus={() => setEditing(true)}
      onBlur={() => setEditing(false)}
      onChange={(event) => onValueChange(event.target.value)}
      inputClassName="font-mono tabular-nums"
      hint={
        warning ? (
          <span role="status" className="flex items-start gap-1.5 font-bold text-ink">
            <TriangleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
            {warning} Cek lagi supaya transfer teman tidak nyasar.
          </span>
        ) : undefined
      }
    />
  );
}
