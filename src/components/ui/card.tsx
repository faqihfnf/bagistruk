import type { HTMLAttributes } from "react";
import { cn } from "./cn";

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: "section" | "div" | "article";
  flat?: boolean;
}

export function Card({ as: Tag = "section", flat = false, className, ...rest }: CardProps) {
  return (
    <Tag
      className={cn(
        "rounded-xl border-2 border-ink bg-surface",
        !flat && "shadow-hard",
        className
      )}
      {...rest}
    />
  );
}
