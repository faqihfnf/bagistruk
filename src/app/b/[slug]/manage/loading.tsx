import { ManageBillSkeleton } from "@/components/bill/bill-skeletons";
import { AppHeader } from "@/components/layout/app-header";
import { PageBody } from "@/components/layout/page-frame";

/** Overrides the friend-page skeleton from the parent segment while the manage page loads. */
export default function ManageBillLoading() {
  return (
    <>
      <AppHeader />
      <PageBody width="wide">
        <ManageBillSkeleton />
      </PageBody>
    </>
  );
}
