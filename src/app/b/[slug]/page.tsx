import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/layout/app-header";
import { PageBody } from "@/components/layout/page-frame";
import { PublicBill } from "@/components/bill/public-bill";
import { buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { formatRupiah } from "@/lib/money";
import { resolveAppOrigin } from "@/server/origin";
import { loadPublicBill } from "./load-bill";

export async function generateMetadata({ params }: PageProps<"/b/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const result = await loadPublicBill(slug);
  // The Open Graph image file is attached either way, so it always needs an absolute base.
  const metadataBase = new URL(await resolveAppOrigin());
  if (result.kind !== "ready") return { metadataBase, title: "Tagihan patungan", robots: { index: false } };

  const { bill } = result.payload;
  const title = `${bill.title}: ${formatRupiah(bill.totals.computed)}`;
  const description = `Total ${formatRupiah(bill.totals.computed)} untuk ${bill.participants.length} orang. Buka untuk melihat bagianmu dan tujuan transfernya.`;

  return {
    metadataBase,
    title,
    description,
    // Bill links are shared privately; keep them out of search results.
    robots: { index: false, follow: false },
    openGraph: { type: "website", siteName: "BagiStruk", locale: "id_ID", title, description, url: `/b/${slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PublicBillPage({ params }: PageProps<"/b/[slug]">) {
  const { slug } = await params;
  const result = await loadPublicBill(slug);

  return (
    <>
      <AppHeader />
      {result.kind === "ready" ? (
        <PageBody>
          <PublicBill payload={result.payload} />
        </PageBody>
      ) : (
        <PageBody width="narrow" className="space-y-3">
          <Notice tone="error" title="Tagihan belum bisa dibuka">
            {result.message}
          </Notice>
          <Link href="/" className={buttonClasses({ block: true })}>
            Ke halaman utama
          </Link>
        </PageBody>
      )}
    </>
  );
}
