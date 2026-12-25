/**
 * Cloudflare Turnstile in the browser. The script is loaded only when a form needs it, from
 * Cloudflare's own URL: Cloudflare warns that a proxied or cached copy breaks on their updates.
 */
export const TURNSTILE_SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

const SCRIPT_TIMEOUT_MS = 15_000;

export interface TurnstileRenderOptions {
  sitekey: string;
  theme?: "auto" | "light" | "dark";
  language?: string;
  size?: "normal" | "flexible" | "compact";
  callback?: (token: string) => void;
  "error-callback"?: (code: string) => boolean | void;
  "expired-callback"?: () => void;
  "timeout-callback"?: () => void;
  "unsupported-callback"?: () => void;
}

/** The part of `window.turnstile` this app uses. */
export interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileRenderOptions): string | undefined;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;

/** Loads api.js once. A failed or stalled load is forgotten, so calling again starts a fresh one. */
export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (loading) return loading;

  const attempt = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    let settled = false;

    const finish = (api: TurnstileApi | null, error?: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (api) return resolve(api);
      script.remove();
      if (loading === attempt) loading = null;
      reject(error);
    };
    const timer = window.setTimeout(
      () => finish(null, new Error(`Script Turnstile tidak termuat dalam ${SCRIPT_TIMEOUT_MS / 1000} detik.`)),
      SCRIPT_TIMEOUT_MS
    );
    script.onload = () =>
      finish(window.turnstile ?? null, new Error("Script Turnstile termuat, tetapi window.turnstile tidak ada."));
    script.onerror = () => finish(null, new Error("Script Turnstile gagal dimuat (jaringan atau pemblokir iklan)."));
    document.head.append(script);
  });
  loading = attempt;
  return attempt;
}

export type TurnstileProblem =
  | { kind: "script" }
  | { kind: "widget"; code: string }
  | { kind: "unsupported" }
  | { kind: "timeout" };

/** What the visitor reads under the widget, and what they can do about it. */
export function turnstileProblemMessage(problem: TurnstileProblem, googleAvailable: boolean): string {
  const otherWay = googleAvailable ? " Kamu juga bisa masuk dengan Google." : "";
  switch (problem.kind) {
    case "script":
      return `Kotak verifikasi Cloudflare tidak bisa dimuat. Periksa koneksi internet atau matikan pemblokir iklan untuk situs ini, lalu coba lagi.${otherWay}`;
    case "unsupported":
      return `Browser ini tidak didukung verifikasi Cloudflare. Perbarui browser lalu muat ulang halaman.${otherWay}`;
    case "timeout":
      return `Verifikasi belum selesai setelah 1 menit. Selesaikan kotak verifikasi di atas, atau tekan Coba lagi.${otherWay}`;
    case "widget":
      return `Verifikasi keamanan gagal (kode ${problem.code}). Coba lagi. Kalau tetap gagal, matikan VPN atau pemblokir iklan.${otherWay}`;
  }
}
