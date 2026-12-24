import type { Metadata } from "next";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { PaymentMethods } from "@/components/dashboard/payments/payment-methods";
import { listPaymentMethods } from "@/server/account/service";
import { requirePageUser } from "@/server/auth/viewer";

export const metadata: Metadata = {
  title: "Rekening & QRIS",
  robots: { index: false },
};

export default async function PaymentsPage() {
  const access = await requirePageUser("/dashboard/payments");
  if (access.kind === "unconfigured") return <AuthUnavailable message={access.message} />;
  return <PaymentMethods methods={await listPaymentMethods(access.user.id)} />;
}
