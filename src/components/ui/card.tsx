import type { HTMLAttributes } from "react";
import { cn } from "./cn";

const TONE_CLASSES = {
  surface: "bg-surface",
  muted: "bg-muted",
  caution: "bg-pending-soft",
  pending: "bg-pending",
  paid: "bg-paid",
} as const;

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: "section" | "div" | "article" | "figure";
  flat?: boolean;
  /** Background is a prop, not a className override: `cn` joins classes without merging them. */
  tone?: keyof typeof TONE_CLASSES;
}

export function Card({ as: Tag = "section", flat = false, tone = "surface", className, ...rest }: CardProps) {
  return (
    <Tag
      className={cn("rounded-xl border-2 border-ink", TONE_CLASSES[tone], !flat && "shadow-hard", className)}
      {...rest}
    />
  );
}
