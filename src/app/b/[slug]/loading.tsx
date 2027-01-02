import { PublicBillSkeleton } from "@/components/bill/bill-skeletons";
import { AppHeader } from "@/components/layout/app-header";
import { PageBody } from "@/components/layout/page-frame";

export default function PublicBillLoading() {
  return (
    <>
      <AppHeader />
      <PageBody>
        <PublicBillSkeleton />
      </PageBody>
    </>
  );
}
