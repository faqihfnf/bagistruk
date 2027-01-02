"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import type { useReceiptScan } from "@/hooks/use-receipt-scan";
import { formatDate } from "@/lib/format-date";
import { ReceiptScan } from "./receipt-scan";

type Scan = ReturnType<typeof useReceiptScan>;

/** What is left of this month's AI scans, or null when the server could not say. */
export interface QuotaLeft {
  left: number;
  limit: number;
  resetAt: string;
}

interface UploadStepProps {
  title: string;
  onTitleChange: (value: string) => void;
  scan: Scan;
  quota: QuotaLeft | null;
  onManual: () => void;
}

function ScanProgress({ scan }: { scan: Scan }) {
  const compressing = scan.phase === "compressing";
  return (
    <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-4 shadow-hard" aria-live="polite">
      <ReceiptScan preview={scan.preview} />
      <ol className="space-y-2 text-sm font-semibold">
        <li className="flex items-center gap-2">
          {compressing ? <CurrentStep /> : <CheckMark />}
          Mengecilkan gambar (lebar maks. 1200 px)
        </li>
        <li className={compressing ? "flex items-center gap-2 text-ink-soft" : "flex items-center gap-2"}>
          {compressing ? <span className="size-4 shrink-0" aria-hidden="true" /> : <CurrentStep />}
          Menyimpan foto dan membaca isi struk
        </li>
      </ol>
      <p className="text-xs text-ink-soft">
        Paling lama 45 detik. Kalau gagal, kamu bisa mencoba lagi atau mengisi manual.
      </p>
      <Button size="sm" onClick={scan.cancel}>
        Batalkan
      </Button>
    </div>
  );
}

/** The step running now; the scan animation above already shows the work in progress. */
function CurrentStep() {
  return (
    <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center">
      <span className="size-2.5 animate-pulse rounded-full border border-ink bg-cta motion-reduce:animate-none" />
    </span>
  );
}

function CheckMark() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden="true">
      <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function UploadStep({ title, onTitleChange, scan, quota, onManual }: UploadStepProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = scan.phase === "compressing" || scan.phase === "reading";
  const exhausted = quota !== null && quota.left === 0;

  const pickFile = () => fileInput.current?.click();

  return (
    // Phones read top to bottom: intro, title, upload, then the trust note. On desktop the upload
    // panel takes the right column beside them; the last left row absorbs any extra height.
    <div className="grid gap-5 lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr] lg:gap-x-8">
      <div className="space-y-1.5 lg:col-start-1">
        <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.02em]">
          Bagi tagihan dari foto struk
        </h1>
        <p className="text-sm text-ink-soft">
          Struk restoran atau long screenshot GoFood, GrabFood, ShopeeFood. Harga coret diabaikan,
          ongkir dan voucher dipisah, lalu kamu cek dulu sebelum dibagi.
        </p>
      </div>

      <div className="lg:col-start-1">
        <TextField
          label="Judul acara (opsional)"
          placeholder="Misal: Makan siang tim"
          value={title}
          maxLength={160}
          onChange={(event) => onTitleChange(event.target.value)}
          hint="Kosongkan untuk memakai nama restoran dari struk."
        />
      </div>

      <div className="space-y-5 lg:col-start-2 lg:row-span-3 lg:row-start-1">
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void scan.scanFile(file);
          }}
        />

        {busy ? (
          <ScanProgress scan={scan} />
        ) : exhausted ? (
          !scan.quotaExceeded && (
            <Notice tone="warning" title="Kuota scan AI bulan ini habis">
              {quota.limit} scan AI bulan ini sudah terpakai dan kembali penuh pada {formatDate(quota.resetAt)}. Isi
              menu manual tetap tanpa batas.
            </Notice>
          )
        ) : (
          <div className="space-y-3 rounded-xl border-2 border-dashed border-ink bg-surface p-5 text-center">
            <p className="font-extrabold">Foto struk atau screenshot pesanan</p>
            <p className="text-xs text-ink-soft">
              JPG, PNG, atau WebP. Screenshot panjang tetap tajam karena hanya lebarnya yang dikecilkan.
            </p>
            <Button variant="primary" block onClick={pickFile}>
              Pilih foto struk
            </Button>
            {quota && (
              <p className="text-xs text-ink-soft">
                Sisa <span className="font-mono font-bold tabular-nums">{quota.left}</span> dari {quota.limit} scan AI
                bulan ini.
              </p>
            )}
          </div>
        )}

        {scan.phase === "error" && scan.error && (
          <Notice
            tone="error"
            title="Struk belum terbaca"
            action={
              <>
                {scan.canRetry && (
                  <Button size="sm" variant="dark" onClick={() => void scan.retry()}>
                    Coba lagi
                  </Button>
                )}
                <Button size="sm" onClick={scan.continueManually}>
                  Isi manual
                </Button>
                {!scan.quotaExceeded && (
                  <Button size="sm" onClick={pickFile}>
                    Pilih foto lain
                  </Button>
                )}
              </>
            }
          >
            {scan.error}
          </Notice>
        )}

        {!busy && (
          <Button variant={exhausted ? "primary" : "muted"} block onClick={onManual}>
            Isi menu manual tanpa foto
          </Button>
        )}
      </div>

      <div className="space-y-1 self-start rounded-xl bg-muted p-3 text-xs lg:col-start-1">
        <p className="font-extrabold">Teman tidak perlu login, tanpa potongan admin</p>
        <p className="leading-relaxed text-ink-soft">
          Teman transfer langsung ke rekening atau QRIS pribadimu. Foto struk disimpan privat dan
          dihapus otomatis setelah 30 hari.
        </p>
      </div>
    </div>
  );
}
