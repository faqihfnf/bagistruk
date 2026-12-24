import type { Metadata } from "next";
import { Suspense } from "react";
import { HostFlow, HostFlowFallback } from "@/components/bill/host-flow";
import { AppHeader } from "@/components/layout/app-header";
import { MobileFrame } from "@/components/layout/mobile-frame";
import { Notice } from "@/components/ui/notice";
import { requirePageUser } from "@/server/auth/viewer";

export const metadata: Metadata = {
  title: "Scan struk baru",
  robots: { index: false },
};

export default async function NewBillPage() {
  const access = await requirePageUser("/dashboard/new");

  return (
    <MobileFrame>
      {access.kind === "unconfigured" ? (
        <>
          <AppHeader />
          <main className="flex-1 px-4 py-5">
            <Notice tone="error" title="Login belum bisa dipakai">
              {access.message}
            </Notice>
          </main>
        </>
      ) : (
        <Suspense fallback={<HostFlowFallback />}>
          <HostFlow />
        </Suspense>
      )}
    </MobileFrame>
  );
}
