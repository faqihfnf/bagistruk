"use client";

import { Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { loginPath } from "@/lib/auth-redirect";
import { authClient } from "@/lib/client/auth-client";
import { authErrorMessage } from "@/lib/login-errors";
import type { LoginMethods } from "@/server/auth/methods";
import { GoogleIcon } from "./google-icon";

interface LoginCardProps {
  next: string;
  methods: LoginMethods;
  /** From `?error=` after a failed Google or magic-link redirect. */
  initialError: string | null;
}

type EmailState =
  | { phase: "idle" }
  | { phase: "sending" }
  | { phase: "sent"; email: string };

export function LoginCard({ next, methods, initialError }: LoginCardProps) {
  const [error, setError] = useState<string | null>(initialError);
  const [googlePending, setGooglePending] = useState(false);
  const [email, setEmail] = useState("");
  const [emailState, setEmailState] = useState<EmailState>({ phase: "idle" });
  const errorCallbackURL = loginPath(next);

  async function signInWithGoogle() {
    setError(null);
    setGooglePending(true);
    const result = await authClient.signIn.social({ provider: "google", callbackURL: next, errorCallbackURL });
    // On success the browser is already leaving for Google; only failures come back here.
    if (result.error) {
      console.error("Login Google gagal dimulai.", result.error);
      setError(authErrorMessage(result.error));
      setGooglePending(false);
    }
  }

  async function sendMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim();
    if (!address) return;
    setError(null);
    setEmailState({ phase: "sending" });
    const result = await authClient.signIn.magicLink({ email: address, callbackURL: next, errorCallbackURL });
    if (result.error) {
      console.error("Link masuk gagal dikirim.", result.error);
      setError(authErrorMessage(result.error));
      setEmailState({ phase: "idle" });
      return;
    }
    setEmailState({ phase: "sent", email: address });
  }

  const noMethod = !methods.google && methods.email === "off";

  return (
    <Card as="div" className="space-y-5 p-5 sm:p-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-[-0.02em]">
          Masuk ke <Brand />
        </h1>
        <p className="text-sm leading-relaxed text-ink-soft">
          Masuk untuk scan struk, menyimpan riwayat tagihan, rekening, dan QRIS. Teman yang kamu tagih tetap tidak
          perlu login.
        </p>
      </div>

      {error && (
        <Notice tone="error" title="Belum berhasil masuk">
          {error}
        </Notice>
      )}

      {methods.problems.map((problem) => (
        <Notice key={problem} tone="warning" title="Pengaturan login belum lengkap">
          {problem}
        </Notice>
      ))}

      {noMethod && (
        <Notice tone="error" title="Belum ada cara masuk yang aktif">
          Isi GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET, atau RESEND_API_KEY dan EMAIL_FROM, di file .env lalu
          jalankan ulang server.
        </Notice>
      )}

      {methods.google && (
        <Button
          block
          elevated
          loading={googlePending}
          loadingLabel="Membuka Google..."
          onClick={() => void signInWithGoogle()}
        >
          <GoogleIcon />
          Lanjutkan dengan Google
        </Button>
      )}

      {methods.google && methods.email !== "off" && (
        <div className="flex items-center gap-3" aria-hidden="true">
          <span className="flex-1 border-t-2 border-dashed border-ink/25" />
          <span className="text-[11px] font-extrabold uppercase text-ink-soft">atau lewat email</span>
          <span className="flex-1 border-t-2 border-dashed border-ink/25" />
        </div>
      )}

      {methods.email !== "off" &&
        (emailState.phase === "sent" ? (
          <div role="status" className="space-y-2 rounded-xl border-2 border-ink bg-paid/40 p-4 text-sm">
            <p className="flex items-center gap-2 font-extrabold">
              <Mail aria-hidden="true" className="size-4" /> Link masuk sudah dikirim
            </p>
            <p className="leading-relaxed">
              {methods.email === "terminal" ? (
                <>
                  Mode pengembangan: email tidak dikirim. Salin link masuk untuk <strong>{emailState.email}</strong>{" "}
                  dari terminal <code className="font-mono text-xs">npm run dev</code>.
                </>
              ) : (
                <>
                  Cek kotak masuk <strong>{emailState.email}</strong>, lalu buka link di email itu. Link berlaku 10
                  menit. Tidak ada di kotak masuk? Cek folder spam.
                </>
              )}
            </p>
            <button
              type="button"
              className="min-h-11 text-sm font-extrabold underline"
              onClick={() => setEmailState({ phase: "idle" })}
            >
              Ganti alamat email
            </button>
          </div>
        ) : (
          <form onSubmit={(event) => void sendMagicLink(event)} className="space-y-3">
            <TextField
              label="Alamat email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              value={email}
              placeholder="nama@email.com"
              onChange={(event) => setEmail(event.target.value)}
            />
            <Button
              type="submit"
              variant="primary"
              block
              loading={emailState.phase === "sending"}
              loadingLabel="Mengirim link..."
            >
              Kirim link masuk
            </Button>
          </form>
        ))}
    </Card>
  );
}
