import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { HostFlow, HostFlowFallback } from "@/components/bill/host-flow";
import { MobileFrame } from "@/components/layout/mobile-frame";
import { requirePageUser } from "@/server/auth/viewer";

export const metadata: Metadata = {
  title: "Scan struk baru",
  robots: { index: false },
};

export default async function NewBillPage() {
  const access = await requirePageUser("/dashboard/new");
  if (access.kind === "unconfigured") return <AuthUnavailable message={access.message} />;

  return (
    <MobileFrame>
      <Suspense fallback={<HostFlowFallback />}>
        <HostFlow />
      </Suspense>
    </MobileFrame>
  );
}
