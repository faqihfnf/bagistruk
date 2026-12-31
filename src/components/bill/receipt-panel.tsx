"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";

interface ReceiptPanelProps {
  preview: { url: string; width?: number; height?: number };
  /** Opens the full viewer with zoom, for small print the panel cannot show. */
  onEnlarge: () => void;
  className?: string;
}

/** The scanned receipt beside the items on wide screens, so both can be compared without a sheet. */
export function ReceiptPanel({ preview, onEnlarge, className }: ReceiptPanelProps) {
  const [failed, setFailed] = useState(false);
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex items-center justify-between gap-2 border-b-2 border-ink px-3 py-2">
        <p className="text-sm font-extrabold">Struk asli</p>
        <Button size="sm" onClick={onEnlarge}>
          Perbesar
        </Button>
      </div>
      {failed ? (
        <p className="p-3 text-sm text-ink-soft">Pratinjau foto tidak bisa ditampilkan. Isi struk tetap bisa dicek di kiri.</p>
      ) : (
        <div className="max-h-[30dvh] overflow-y-auto bg-muted">
          <img
            src={preview.url}
            width={preview.width}
            height={preview.height}
            alt="Foto struk yang diunggah"
            onError={() => setFailed(true)}
            className="h-auto w-full"
          />
        </div>
      )}
    </Card>
  );
}
