"use client";

import { Mail } from "lucide-react";
import { useState } from "react";
import { Brand, BrandMark } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { loginPath } from "@/lib/auth-redirect";
import { authClient } from "@/lib/client/auth-client";
import { NETWORK_ERROR, authErrorMessage } from "@/lib/login-errors";
import type { LoginMethods } from "@/server/auth/methods";
import { EmailLoginForm } from "./email-login-form";
import { GoogleIcon } from "./google-icon";

interface LoginCardProps {
  next: string;
  methods: LoginMethods;
  /** From `?error=` after a failed Google or magic-link redirect. */
  initialError: string | null;
}


export function LoginCard({ next, methods, initialError }: LoginCardProps) {
  const [error, setError] = useState<string | null>(initialError);
  const [googlePending, setGooglePending] = useState(false);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const errorCallbackURL = loginPath(next);

  async function signInWithGoogle() {
    setError(null);
    setGooglePending(true);
    try {
      const result = await authClient.signIn.social({ provider: "google", callbackURL: next, errorCallbackURL });
      // On success the browser is already leaving for Google; only failures come back here.
      if (!result.error) return;
      console.error("Login Google gagal dimulai.", result.error);
      setError(authErrorMessage(result.error));
    } catch (failure) {
      console.error("Permintaan login Google tidak sampai ke server.", failure);
      setError(NETWORK_ERROR);
    }
    setGooglePending(false);
  }

  const noMethod = !methods.google && methods.email === "off";

  return (
    <Card as="div" className="space-y-5 p-5 sm:p-6">
      <div className="space-y-2">
        <BrandMark className="mb-3 size-11" />
        <h1 className="text-2xl font-extrabold tracking-[-0.02em]">
          Masuk ke <Brand mark={false} />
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
          Isi GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET, atau SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD, dan
          EMAIL_FROM, di file .env lalu jalankan ulang server.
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
        (sentTo ? (
          <div role="status" className="space-y-2 rounded-xl border-2 border-ink bg-paid/40 p-4 text-sm">
            <p className="flex items-center gap-2 font-extrabold">
              <Mail aria-hidden="true" className="size-4" /> Link masuk sudah dikirim
            </p>
            <p className="leading-relaxed">
              {methods.email === "terminal" ? (
                <>
                  Mode pengembangan: email tidak dikirim. Salin link masuk untuk <strong>{sentTo}</strong>{" "}
                  dari terminal <code className="font-mono text-xs">npm run dev</code>.
                </>
              ) : (
                <>
                  Cek kotak masuk <strong>{sentTo}</strong>, lalu buka link di email itu. Link berlaku 10
                  menit.
                </>
              )}
            </p>
            {methods.email === "smtp" && (
              <p className="leading-relaxed">
                <strong>Tidak ada di kotak masuk?</strong> Cek folder Spam
                {methods.emailSender ? (
                  <>
                    , atau cari email dari <strong className="wrap-anywhere">{methods.emailSender}</strong>.
                  </>
                ) : (
                  "."
                )}
              </p>
            )}
            <button
              type="button"
              className="min-h-11 text-sm font-extrabold underline"
              onClick={() => setSentTo(null)}
            >
              Ganti alamat email
            </button>
          </div>
        ) : (
          <EmailLoginForm
            email={email}
            onEmailChange={setEmail}
            next={next}
            errorCallbackURL={errorCallbackURL}
            turnstileSiteKey={methods.turnstileSiteKey}
            googleAvailable={methods.google}
            onError={setError}
            onSent={setSentTo}
          />
        ))}
    </Card>
  );
}
