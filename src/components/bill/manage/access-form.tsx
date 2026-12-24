"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { loginPath } from "@/lib/auth-redirect";
import { tokenFromManageLink } from "@/lib/client/host-tokens";

export type AccessProblem = "missing" | "rejected" | "other-account";

interface AccessFormProps {
  slug: string;
  reason: AccessProblem;
  onToken: (token: string) => void;
}

const NOTICES: Record<AccessProblem, { tone: "error" | "warning"; title: string; body: string }> = {
  missing: {
    tone: "warning",
    title: "Tautan kelola tidak ada di browser ini",
    body: "Halaman ini hanya untuk Host. Masuk dengan akun yang membuat tagihan, atau tempel tautan kelola pribadi yang kamu simpan saat menerbitkan tagihan.",
  },
  rejected: {
    tone: "error",
    title: "Tautan kelola tidak cocok",
    body: "Token di tautan ini bukan milik tagihan ini. Masuk dengan akun yang membuat tagihan, atau tempel tautan kelola yang benar.",
  },
  "other-account": {
    tone: "warning",
    title: "Tagihan ini dibuat dari akun lain",
    body: "Akun yang sedang masuk bukan pembuat tagihan ini. Tempel tautan kelola pribadinya untuk mengelola.",
  },
};

/** Recovery path when this browser cannot prove it is the Host: log in, or paste the manage link. */
export function AccessForm({ slug, reason, onToken }: AccessFormProps) {
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const notice = NOTICES[reason];

  return (
    <div className="space-y-4">
      <Notice tone={notice.tone} title={notice.title}>
        {notice.body}
      </Notice>

      {reason !== "other-account" && (
        <Link href={loginPath(`/b/${slug}/manage`)} className={buttonClasses({ block: true, variant: "dark" })}>
          Masuk sebagai pembuat tagihan
        </Link>
      )}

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
        <Button type="submit" block disabled={!link.trim()}>
          Buka halaman kelola
        </Button>
      </form>

      <Link href={`/b/${slug}`} className={buttonClasses({ block: true, variant: "muted" })}>
        Lihat halaman teman
      </Link>
    </div>
  );
}
