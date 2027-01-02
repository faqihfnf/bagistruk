"use client";

import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { formatThousands, parseRupiahInput } from "@/lib/money";
import { cn } from "./cn";

export const inputClasses =
  "min-h-11 w-full rounded-lg border-2 border-ink bg-surface px-3 py-2 text-sm font-semibold text-ink placeholder:text-ink-soft/70 focus:bg-canvas disabled:bg-muted";

export interface FieldShellProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  labelClassName?: string;
  className?: string;
  children: ReactNode;
}

export function FieldShell({ id, label, hint, error, labelClassName, className, children }: FieldShellProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <label htmlFor={id} className={cn("block text-xs font-bold text-ink", labelClassName)}>
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs font-bold text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  labelClassName?: string;
  inputClassName?: string;
}

export function TextField({
  label,
  hint,
  error,
  className,
  labelClassName,
  inputClassName,
  ...inputProps
}: TextFieldProps) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} labelClassName={labelClassName} className={className}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={cn(inputClasses, inputClassName)}
        {...inputProps}
      />
    </FieldShell>
  );
}

interface MoneyFieldProps {
  label: ReactNode;
  value: number;
  onValueChange: (value: number) => void;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  labelClassName?: string;
  inputClassName?: string;
  disabled?: boolean;
}

/** Whole-Rupiah input: digits only, shown with thousand separators, numeric keypad on phones. */
export function MoneyField({
  label,
  value,
  onValueChange,
  hint,
  error,
  className,
  labelClassName,
  inputClassName,
  disabled,
}: MoneyFieldProps) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} labelClassName={labelClassName} className={className}>
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-xs font-bold text-ink-soft"
        >
          Rp
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          disabled={disabled}
          value={value === 0 ? "" : formatThousands(value)}
          placeholder="0"
          onChange={(event) => onValueChange(parseRupiahInput(event.target.value))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cn(inputClasses, "pl-9 text-right font-mono tabular-nums", inputClassName)}
        />
      </div>
    </FieldShell>
  );
}

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  legend: string;
  value: T;
  options: Array<SegmentedOption<T>>;
  onChange: (value: T) => void;
  hideLegend?: boolean;
  className?: string;
}

/** Native radio group styled as segments, so arrow keys and screen readers work out of the box. */
export function SegmentedControl<T extends string>({
  legend,
  value,
  options,
  onChange,
  hideLegend = false,
  className,
}: SegmentedControlProps<T>) {
  const name = useId();
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className={cn("mb-1 text-xs font-bold", hideLegend && "sr-only")}>{legend}</legend>
      <div className="flex rounded-lg border-2 border-ink bg-muted p-0.5">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "relative flex min-h-11 flex-1 items-center justify-center rounded-md px-2 text-xs font-extrabold",
              "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink",
              value === option.value ? "bg-active text-ink ring-2 ring-inset ring-ink" : "text-ink"
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
