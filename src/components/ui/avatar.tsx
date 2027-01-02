import { cn } from "./cn";

export function Avatar({ name, color, className }: { name: string; color: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink text-sm font-extrabold text-on-accent",
        className
      )}
      style={{ backgroundColor: color }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
