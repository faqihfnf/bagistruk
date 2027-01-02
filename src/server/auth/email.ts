import { APIError } from "better-auth/api";
import { buildMessage } from "@/server/email/mime";
import { SmtpError, sendSmtpMail } from "@/server/email/smtp";
import { EMAIL_ENV_KEYS, MissingEnvError, getEmailConfig } from "@/server/env";
import { magicLinkEmail } from "./magic-link-email";

/** SMTP needs several round trips (greeting, EHLO, AUTH, MAIL, RCPT, DATA), so it gets longer than an HTTP call. */
const SEND_TIMEOUT_MS = 15_000;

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
