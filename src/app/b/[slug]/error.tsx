"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { PageBody } from "@/components/layout/page-frame";
import { Button, buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export default function BillError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("Halaman tagihan gagal dimuat.", error);
  }, [error]);

  return (
    <>
      <AppHeader />
      <PageBody width="narrow" className="space-y-3">
        <Notice
          tone="error"
          title="Tagihan gagal dimuat"
          action={
            <Button variant="dark" onClick={retry}>
              Coba lagi
            </Button>
          }
        >
          Server sedang tidak bisa mengambil data tagihan. Periksa koneksi internet, lalu coba lagi.
        </Notice>
        <Link href="/" className={buttonClasses({ block: true, variant: "muted" })}>
          Ke halaman utama
        </Link>
      </PageBody>
    </>
  );
}
