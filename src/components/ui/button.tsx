import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "muted"
  | "success"
  | "warning"
  | "danger"
  | "dark";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-cta text-on-accent",
  secondary: "bg-surface text-ink",
  muted: "bg-muted text-ink",
  success: "bg-paid text-ink",
  warning: "bg-pending text-ink",
  danger: "bg-unpaid text-ink",
  dark: "bg-ink text-canvas",
};

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: "md" | "sm";
  block?: boolean;
  /** Hard shadow marks the one main action on a screen; defaults to true for primary. */
  elevated?: boolean;
  className?: string;
}

export function buttonClasses({
  variant = "secondary",
  size = "md",
  block = false,
  elevated = variant === "primary",
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-xl border-2 border-ink text-center font-extrabold leading-tight",
    "transition-transform disabled:opacity-60 aria-disabled:opacity-60",
    size === "md" ? "min-h-12 px-4 py-2.5 text-sm" : "min-h-11 px-3 py-2 text-xs",
    VARIANT_CLASSES[variant],
    elevated &&
      "shadow-hard enabled:active:translate-x-[2px] enabled:active:translate-y-[2px] enabled:active:shadow-none",
    block && "w-full",
    className
  );
}

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    Omit<ButtonStyleOptions, "className"> {
  loading?: boolean;
  loadingLabel?: string;
}

export function Button({
  variant,
  size,
  block,
  elevated,
  loading = false,
  loadingLabel,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, block, elevated, className })}
      {...rest}
    >
      {loading ? (
        // The label pulses like a skeleton instead of a spinner; aria-busy tells screen readers.
        <span className="inline-flex animate-pulse items-center gap-2 motion-reduce:animate-none">
          {loadingLabel ?? children}
        </span>
      ) : (
        children
      )}
    </button>
  );
}
