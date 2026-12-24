import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getViewer } from "@/server/auth/viewer";

/**
 * Wraps the dashboard pages in the app shell. Without a session it renders the page bare:
 * each page's own guard then redirects to login or explains the missing configuration.
 */
export default async function DashboardShellLayout({ children }: { children: ReactNode }) {
  const viewer = await getViewer();
  if (viewer.kind !== "signed-in") return children;
  return <DashboardShell user={viewer.user}>{children}</DashboardShell>;
}
