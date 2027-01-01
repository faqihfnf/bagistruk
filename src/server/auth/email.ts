import { APIError } from "better-auth/api";
import { buildMessage } from "@/server/email/mime";
import { SmtpError, sendSmtpMail } from "@/server/email/smtp";
import { EMAIL_ENV_KEYS, MissingEnvError, getEmailConfig } from "@/server/env";

/** SMTP needs several round trips (greeting, EHLO, AUTH, MAIL, RCPT, DATA), so it gets longer than an HTTP call. */
const SEND_TIMEOUT_MS = 15_000;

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

/** What the login form shows for each way an SMTP send can fail; the raw reply goes to the log. */
function smtpFailure(error: SmtpError): APIError {
  const code = error.code ? ` (kode ${error.code})` : "";
  switch (error.stage) {
    case "auth":
      return new APIError("BAD_GATEWAY", {
        message: `Server email menolak login SMTP${code}. Periksa SMTP_USERNAME dan SMTP_PASSWORD.`,
      });
    case "sender":
      return new APIError("BAD_GATEWAY", {
        message: `Server email menolak alamat pengirim${code}. Pastikan domain EMAIL_FROM sudah diverifikasi di Sumopod.`,
      });
    case "recipient":
      return new APIError("BAD_REQUEST", {
        message: `Alamat email tujuan ditolak server email${code}. Periksa penulisannya, atau masuk dengan Google.`,
      });
    case "data":
      return new APIError("BAD_GATEWAY", {
        message: `Email link masuk gagal dikirim${code}. Kalau terus berulang, cek sisa kredit SMTP di Sumopod. Sementara ini, masuk dengan Google.`,
      });
    default:
      return new APIError("BAD_GATEWAY", {
        message: "Server tidak bisa menghubungi layanan email. Coba lagi, atau masuk dengan Google.",
      });
  }
}

/**
 * Sends the magic link over SMTP (Sumopod SMTP in production). Without the SMTP keys,
 * `next dev` prints the link to the terminal instead; every other environment answers 503
 * with the missing keys.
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
      console.info(`[auth] SMTP belum diisi. Link masuk untuk ${email}:\n${url}`);
      return;
    }
    const missing = new MissingEnvError("Email link masuk", [...EMAIL_ENV_KEYS]);
    throw new APIError("SERVICE_UNAVAILABLE", { message: missing.message });
  }

  let message: string;
  try {
    message = buildMessage({ from: config.from, to: email, ...magicLinkEmail(url) });
  } catch (error) {
    throw new APIError("BAD_REQUEST", {
      message: error instanceof Error ? error.message : "Alamat email tujuan tidak valid.",
    });
  }

  try {
    await sendSmtpMail({
      host: config.host,
      port: config.port,
      username: config.username,
      password: config.password,
      from: config.from.address,
      to: email,
      message,
      timeoutMs: SEND_TIMEOUT_MS,
    });
  } catch (error) {
    console.error(`[auth] Email link masuk ke ${config.host}:${config.port} gagal.`, error);
    if (error instanceof SmtpError) throw smtpFailure(error);
    throw new APIError("BAD_GATEWAY", {
      message: "Email link masuk gagal dikirim karena kesalahan server. Coba lagi, atau masuk dengan Google.",
    });
  }
}
