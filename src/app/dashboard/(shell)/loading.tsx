import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

/** Shown inside the dashboard shell, so the header and tabs stay while a page loads. */
export default function DashboardLoading() {
  return <DashboardSkeleton />;
}
