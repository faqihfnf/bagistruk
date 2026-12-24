import Link from "next/link";
import { AppHeader } from "@/components/layout/app-header";
import { buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export default function BillNotFound() {
  return (
    <>
      <AppHeader />
      <div className="space-y-3 px-4 py-6">
        <Notice tone="warning" title="Tagihan tidak ditemukan">
          Link ini salah ketik atau tagihannya sudah dihapus. Minta Host mengirim ulang link dari BagiStruk.
        </Notice>
        <Link href="/" className={buttonClasses({ block: true })}>
          Buat tagihan sendiri
        </Link>
      </div>
    </>
  );
}
