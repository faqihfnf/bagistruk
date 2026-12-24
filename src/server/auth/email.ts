import { APIError } from "better-auth/api";
import { MissingEnvError, getEmailConfig } from "@/server/env";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const SEND_TIMEOUT_MS = 10_000;

export const MAGIC_LINK_TTL_MINUTES = 10;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function magicLinkEmail(url: string) {
  const href = escapeHtml(url);
  return {
    subject: "Link masuk BagiStruk",
    text: [
      "Klik link ini untuk masuk ke BagiStruk:",
      url,
      "",
      `Link berlaku ${MAGIC_LINK_TTL_MINUTES} menit dan hanya bisa dipakai sekali.`,
      "Kalau kamu tidak meminta link ini, abaikan email ini.",
    ].join("\n"),
    html: `<p>Klik tombol di bawah untuk masuk ke BagiStruk.</p>
<p><a href="${href}" style="display:inline-block;padding:12px 18px;border:2px solid #171717;border-radius:12px;background:#FF6B35;color:#171717;font-weight:800;text-decoration:none">Masuk ke BagiStruk</a></p>
<p>Link berlaku ${MAGIC_LINK_TTL_MINUTES} menit dan hanya bisa dipakai sekali. Kalau tombol tidak bisa ditekan, salin link ini:<br><a href="${href}">${href}</a></p>
<p>Kalau kamu tidak meminta link ini, abaikan email ini.</p>`,
  };
}

/**
 * Sends the magic link through Resend's HTTP API (fetch only, so it runs on Workers).
 * Without RESEND_API_KEY/EMAIL_FROM, `next dev` prints the link to the terminal instead;
 * every other environment answers 503 with the missing keys.
 */
export async function sendMagicLinkEmail(email: string, url: string): Promise<void> {
  let config: ReturnType<typeof getEmailConfig>;
  try {
    config = getEmailConfig();
  } catch (error) {
    if (error instanceof MissingEnvError) throw new APIError("SERVICE_UNAVAILABLE", { message: error.message });
    throw error;
  }

  if (!config) {
    if (process.env.NODE_ENV === "development") {
      console.info(`[auth] RESEND_API_KEY dan EMAIL_FROM kosong. Link masuk untuk ${email}:\n${url}`);
      return;
    }
    const missing = new MissingEnvError("Email link masuk", ["RESEND_API_KEY", "EMAIL_FROM"]);
    throw new APIError("SERVICE_UNAVAILABLE", { message: missing.message });
  }

  const content = magicLinkEmail(url);
  let response: Response;
  try {
    response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: config.from, to: [email], ...content }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
  } catch (cause) {
    console.error("[auth] Resend tidak bisa dihubungi.", cause);
    throw new APIError("BAD_GATEWAY", {
      message: "Server tidak bisa menghubungi layanan email. Coba lagi, atau masuk dengan Google.",
    });
  }

  if (!response.ok) {
    console.error(`[auth] Resend menolak email (status ${response.status}).`, await response.text());
    const message =
      response.status === 401 || response.status === 403
        ? `Layanan email menolak kunci API (status ${response.status}). Periksa RESEND_API_KEY dan domain EMAIL_FROM.`
        : `Email link masuk gagal dikirim (status ${response.status}). Coba lagi, atau masuk dengan Google.`;
    throw new APIError("BAD_GATEWAY", { message });
  }
}
