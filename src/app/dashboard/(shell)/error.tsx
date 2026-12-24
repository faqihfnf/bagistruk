"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("Dashboard gagal dimuat.", error);
  }, [error]);

  return (
    <Notice
      tone="error"
      title="Riwayat struk gagal dimuat"
      action={
        <Button variant="dark" onClick={retry}>
          Coba lagi
        </Button>
      }
    >
      Server sedang tidak bisa mengambil data akunmu. Periksa koneksi internet, lalu coba lagi.
    </Notice>
  );
}
