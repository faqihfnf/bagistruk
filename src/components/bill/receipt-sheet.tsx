"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";

const ZOOM_LEVELS = [1, 1.5, 2, 3];

interface ReceiptSheetProps {
  open: boolean;
  onClose: () => void;
  /** Dimensions are known for a fresh scan; a stored receipt from R2 comes without them. */
  preview: { url: string; width?: number; height?: number } | null;
  title?: string;
}

export function ReceiptSheet({ open, onClose, preview, title = "Struk asli" }: ReceiptSheetProps) {
  const [zoomIndex, setZoomIndex] = useState(0);
  const zoom = ZOOM_LEVELS[zoomIndex];

  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      {preview ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Button size="sm" disabled={zoomIndex === 0} onClick={() => setZoomIndex((i) => i - 1)} aria-label="Perkecil">
              −
            </Button>
            <span className="min-w-14 text-center font-mono text-xs font-bold tabular-nums">{zoom * 100}%</span>
            <Button
              size="sm"
              disabled={zoomIndex === ZOOM_LEVELS.length - 1}
              onClick={() => setZoomIndex((i) => i + 1)}
              aria-label="Perbesar"
            >
              +
            </Button>
            <span className="text-xs text-ink-soft">Geser untuk melihat bagian lain.</span>
          </div>
          <div className="max-h-[68dvh] overflow-auto rounded-lg border-2 border-ink bg-muted">
            <img
              src={preview.url}
              width={preview.width}
              height={preview.height}
              alt="Foto struk yang diunggah"
              style={{ width: `${zoom * 100}%`, maxWidth: "none", height: "auto" }}
            />
          </div>
        </div>
      ) : (
        <p className="text-sm text-ink-soft">
          Pratinjau tidak tersedia setelah halaman dimuat ulang. Foto tetap tersimpan bersama tagihan.
        </p>
      )}
    </BottomSheet>
  );
}
