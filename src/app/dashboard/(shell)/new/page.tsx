import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { HostFlow, HostFlowFallback } from "@/components/bill/host-flow";
import { firstName } from "@/lib/initials";
import type { ScanSetup } from "@/lib/saved-presets";
import { loadScanSetup } from "@/server/account/service";
import { requirePageUser } from "@/server/auth/viewer";

export const metadata: Metadata = {
  title: "Scan struk baru",
  robots: { index: false },
};

/** Presets only save typing: if they fail to load, the scan flow still works and says why. */
async function loadSetup(userId: string): Promise<{ setup: ScanSetup | null; setupError: string | null }> {
  try {
    return { setup: await loadScanSetup(userId), setupError: null };
  } catch (error) {
    console.error("[dashboard/new] Rekening, grup, dan kuota gagal dimuat.", error);
    return { setup: null, setupError: "Server sedang tidak bisa mengambil data akunmu." };
  }
}

export default async function NewBillPage() {
  const access = await requirePageUser("/dashboard/new");
  if (access.kind === "unconfigured") return <AuthUnavailable message={access.message} />;
  const { setup, setupError } = await loadSetup(access.user.id);

  // Rendered inside the dashboard shell, which supplies the header, navigation and page column.
  return (
    <Suspense fallback={<HostFlowFallback />}>
      <HostFlow setup={setup} setupError={setupError} hostName={firstName(access.user.name)} />
    </Suspense>
  );
}
