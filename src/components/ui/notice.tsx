import type { ReactNode } from "react";
import { cn } from "./cn";

type NoticeTone = "warning" | "error" | "info" | "success";

const TONE_CLASSES: Record<NoticeTone, string> = {
  warning: "bg-pending",
  error: "bg-unpaid",
  info: "bg-info-soft",
  success: "bg-paid",
};

interface NoticeProps {
  tone: NoticeTone;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function Notice({ tone, title, children, action, className }: NoticeProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("space-y-2 rounded-xl border-2 border-ink p-3 text-sm", TONE_CLASSES[tone], className)}
    >
      <p className="font-extrabold leading-snug">{title}</p>
      {children && <div className="leading-relaxed text-ink">{children}</div>}
      {action && <div className="flex flex-wrap gap-2 pt-1">{action}</div>}
    </div>
  );
}
