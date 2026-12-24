import type { ReactNode } from "react";

/** Title row of a dashboard page, with an optional main action beside it on desktop. */
export function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-sm text-ink-soft">{description}</p>
      </div>
      {action}
    </div>
  );
}
