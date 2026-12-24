"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { tokenFromManageLink } from "@/lib/client/host-tokens";

interface AccessFormProps {
  slug: string;
  reason: "missing" | "rejected";
  onToken: (token: string) => void;
}

/** Recovery path when this browser has no valid token: paste the private manage link. */
export function AccessForm({ slug, reason, onToken }: AccessFormProps) {
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <Notice
        tone={reason === "rejected" ? "error" : "warning"}
        title={reason === "rejected" ? "Tautan kelola tidak cocok" : "Tautan kelola tidak ada di browser ini"}
      >
        {reason === "rejected"
          ? "Token di tautan ini bukan milik tagihan ini. Tempel tautan kelola yang benar."
          : "Halaman ini hanya untuk Host. Tempel tautan kelola pribadi yang kamu simpan saat menerbitkan tagihan."}
      </Notice>

      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          const token = tokenFromManageLink(link.trim());
          if (!token) {
            setError("Tautan ini tidak berisi token kelola. Pastikan bagian setelah tanda # ikut tersalin.");
            return;
          }
          setError(null);
          onToken(token);
        }}
      >
        <TextField
          label="Tautan kelola pribadi"
          value={link}
          onChange={(event) => {
            setLink(event.target.value);
            setError(null);
          }}
          inputMode="url"
          placeholder={`/b/${slug}/manage#t=...`}
          error={error ?? undefined}
          autoComplete="off"
        />
        <Button type="submit" variant="dark" block disabled={!link.trim()}>
          Buka halaman kelola
        </Button>
      </form>

      <Link href={`/b/${slug}`} className={buttonClasses({ block: true, variant: "muted" })}>
        Lihat halaman teman
      </Link>
    </div>
  );
}
