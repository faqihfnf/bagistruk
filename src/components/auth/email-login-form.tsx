"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { useTurnstile } from "@/hooks/use-turnstile";
import { authClient } from "@/lib/client/auth-client";
import { NETWORK_ERROR, authErrorMessage } from "@/lib/login-errors";
import { TurnstileBox } from "./turnstile-box";

interface EmailLoginFormProps {
  email: string;
  onEmailChange: (email: string) => void;
  next: string;
  errorCallbackURL: string;
  /** Set when the server checks a Turnstile token on this request. */
  turnstileSiteKey: string | null;
  googleAvailable: boolean;
  onError: (message: string | null) => void;
  onSent: (email: string) => void;
}

type Phase = "idle" | "verifying" | "sending";

export function EmailLoginForm({
  email,
  onEmailChange,
  next,
  errorCallbackURL,
  turnstileSiteKey,
  googleAvailable,
  onError,
  onSent,
}: EmailLoginFormProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const { containerRef, problem, getToken, consume, retry } = useTurnstile(turnstileSiteKey);

  async function sendMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim();
    if (!address) return;
    onError(null);

    let captchaToken: string | null = null;
    if (turnstileSiteKey) {
      setPhase("verifying");
      captchaToken = await getToken();
      // No token: the notice under the widget already says why and offers a retry.
      if (!captchaToken) return setPhase("idle");
    }

    setPhase("sending");
    try {
      const result = await authClient.signIn.magicLink({
        email: address,
        callbackURL: next,
        errorCallbackURL,
        fetchOptions: captchaToken ? { headers: { "x-captcha-response": captchaToken } } : undefined,
      });
      // On success the form gives way to the "sent" message, so the token only matters on failure.
      if (!result.error) return onSent(address);
      console.error("Link masuk gagal dikirim.", result.error);
      onError(authErrorMessage(result.error));
    } catch (error) {
      console.error("Permintaan link masuk tidak sampai ke server.", error);
      onError(NETWORK_ERROR);
    }
    // The token was spent (or may have been); the widget fetches a new one for the next try.
    if (captchaToken) consume();
    setPhase("idle");
  }

  return (
    <form onSubmit={(event) => void sendMagicLink(event)} className="space-y-3">
      <TextField
        label="Alamat email"
        type="email"
        required
        autoComplete="email"
        inputMode="email"
        value={email}
        placeholder="nama@email.com"
        onChange={(event) => onEmailChange(event.target.value)}
      />
      {turnstileSiteKey && (
        <TurnstileBox
          containerRef={containerRef}
          problem={problem}
          onRetry={retry}
          googleAvailable={googleAvailable}
        />
      )}
      <Button
        type="submit"
        variant="primary"
        block
        loading={phase !== "idle"}
        loadingLabel={phase === "verifying" ? "Memverifikasi..." : "Mengirim link..."}
      >
        Kirim link masuk
      </Button>
    </form>
  );
}
