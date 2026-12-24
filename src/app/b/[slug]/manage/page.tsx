import type { Metadata } from "next";
import { Suspense } from "react";
import { ManageBill, ManageBillFallback } from "@/components/bill/manage/manage-bill";

export const metadata: Metadata = {
  title: "Kelola tagihan",
  robots: { index: false, follow: false },
};

export default async function ManageBillPage({ params }: PageProps<"/b/[slug]/manage">) {
  const { slug } = await params;
  return (
    <Suspense fallback={<ManageBillFallback slug={slug} />}>
      <ManageBill slug={slug} />
    </Suspense>
  );
}
