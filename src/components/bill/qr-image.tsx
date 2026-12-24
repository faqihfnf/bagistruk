"use client";

import { Suspense, use } from "react";
import { Spinner } from "@/components/ui/spinner";

type QrResult = { ok: true; url: string } | { ok: false; message: string };

/**
 * One promise per payload, kept outside React so `use()` sees the same promise across
 * retries. `qrcode` is loaded on demand: it is only needed once a friend opens their card.
 */
const qrCache = new Map<string, Promise<QrResult>>();

function qrDataUrl(text: string): Promise<QrResult> {
  let result = qrCache.get(text);
  if (!result) {
    result = import("qrcode")
      .then((QRCode) =>
        QRCode.toDataURL(text, {
          errorCorrectionLevel: "M",
          margin: 2,
          width: 640,
          color: { dark: "#171717", light: "#ffffff" },
        })
      )
      .then(
        (url): QrResult => ({ ok: true, url }),
        (error: unknown): QrResult => {
          console.error("Gagal membuat gambar QR.", error);
          return { ok: false, message: "Gambar QR gagal dibuat di browser ini." };
        }
      );
    qrCache.set(text, result);
  }
  return result;
}

interface QrImageProps {
  text: string;
  alt: string;
}

/** PNG rather than SVG, so a long-press "save image" gives a file payment apps can scan. */
export function QrImage(props: QrImageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex aspect-square w-full max-w-56 items-center justify-center gap-2 rounded-lg border-2 border-ink bg-surface text-xs font-bold">
          <Spinner /> Menyiapkan QR
        </div>
      }
    >
      <QrImageContent {...props} />
    </Suspense>
  );
}

function QrImageContent({ text, alt }: QrImageProps) {
  const result = use(qrDataUrl(text));
  if (!result.ok) {
    return (
      <p role="alert" className="rounded-lg border-2 border-ink bg-unpaid p-3 text-xs font-bold">
        {result.message}
      </p>
    );
  }
  return (
    <img
      src={result.url}
      width={640}
      height={640}
      alt={alt}
      className="mx-auto aspect-square w-full max-w-56 rounded-lg border-2 border-ink bg-surface"
    />
  );
}
