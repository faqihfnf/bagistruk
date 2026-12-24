import { redirect } from "next/navigation";

// The bill history lands here next; until then the dashboard opens the scan flow.
export default function DashboardPage() {
  redirect("/dashboard/new");
}
