import { Suspense } from "react";
import { HostFlow, HostFlowFallback } from "@/components/bill/host-flow";

export default function HomePage() {
  return (
    <Suspense fallback={<HostFlowFallback />}>
      <HostFlow />
    </Suspense>
  );
}
