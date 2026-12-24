"use client";

import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCopyWithToast } from "@/hooks/use-copy-with-toast";
import { whatsappShareUrl } from "@/lib/wa-reminder";

interface ShareCardProps {
  publicUrl: string;
  /** Left out when the owner got in through their account: this browser has no token to share. */
  manageUrl?: string;
  groupSummary: string;
}

export function ShareCard({ publicUrl, manageUrl, groupSummary }: ShareCardProps) {
  const copy = useCopyWithToast();

  return (
    <>
      <Card className="space-y-3 p-4">
        <div>
          <h2 className="text-base font-extrabold">Bagikan ke teman</h2>
          <p className="text-xs text-ink-soft">
            Teman cukup membuka link ini untuk melihat bagiannya. Tanpa daftar akun.
          </p>
        </div>
        <p className="break-all rounded-lg border-2 border-ink bg-muted px-3 py-2 font-mono text-xs">{publicUrl}</p>
        <div className="grid grid-cols-2 gap-2">
          <Button size="sm" onClick={() => void copy(publicUrl, "Link tagihan")}>
            Salin link
          </Button>
          <a
            href={whatsappShareUrl(groupSummary)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses({ size: "sm", variant: "success" })}
          >
            Kirim ke WhatsApp
          </a>
        </div>
        <Button size="sm" variant="muted" block onClick={() => void copy(groupSummary, "Ringkasan grup")}>
          Salin Ringkasan Grup
        </Button>
      </Card>

      {manageUrl && (
        <Card flat tone="caution" className="space-y-2 p-3">
          <h2 className="text-sm font-extrabold">Tautan kelola pribadi</h2>
          <p className="text-xs leading-relaxed">
            Tersimpan di browser ini. Salin dan simpan di catatan pribadimu supaya bisa mengelola dari HP lain
            tanpa login. Jangan dibagikan ke grup: siapa pun yang memegangnya bisa mengubah status pembayaran.
          </p>
          <Button size="sm" onClick={() => void copy(manageUrl, "Tautan kelola")}>
            Salin tautan kelola
          </Button>
        </Card>
      )}
    </>
  );
}
