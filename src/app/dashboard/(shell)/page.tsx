import type { Metadata } from "next";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { BillHistory } from "@/components/dashboard/bill-history";
import { requirePageUser } from "@/server/auth/viewer";
import { listOwnerBills } from "@/server/bills/service";

export const metadata: Metadata = {
  title: "Struk saya",
  robots: { index: false },
};

export default async function DashboardPage() {
  const access = await requirePageUser("/dashboard");
  if (access.kind === "unconfigured") return <AuthUnavailable message={access.message} />;

  const { bills, truncated } = await listOwnerBills(access.user.id);
  return <BillHistory bills={bills} truncated={truncated} now={new Date().toISOString()} />;
}
