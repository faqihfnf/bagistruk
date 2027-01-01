/**
 * Lazy environment access. Nothing here runs at import time, so `next build` and
 * `next typegen` succeed with an empty .env; each getter validates only when a request
 * actually needs that integration.
 */

import { parseMailbox } from "@/server/email/mime";

export type EnvKey =
  | "DATABASE_URL"
  | "R2_ACCOUNT_ID"
  | "R2_ACCESS_KEY_ID"
  | "R2_SECRET_ACCESS_KEY"
  | "R2_BUCKET_NAME"
  | "SUMOPOD_API_KEY"
  | "SUMOPOD_BASE_URL"
  | "SUMOPOD_VISION_MODEL"
  | "PUBLIC_APP_URL"
  | "BETTER_AUTH_SECRET"
  | "BETTER_AUTH_URL"
  | "GOOGLE_CLIENT_ID"
  | "GOOGLE_CLIENT_SECRET"
  | "SMTP_HOST"
  | "SMTP_PORT"
  | "SMTP_USERNAME"
  | "SMTP_PASSWORD"
  | "EMAIL_FROM"
  | "TURNSTILE_SITE_KEY"
  | "TURNSTILE_SECRET_KEY";

export class MissingEnvError extends Error {
  readonly feature: string;
  readonly missing: EnvKey[];

  constructor(feature: string, missing: EnvKey[], message?: string) {
    super(
      message ??
        `${feature} belum dikonfigurasi di server. Isi ${missing.join(", ")} di file .env lalu jalankan ulang server.`
    );
    this.name = "MissingEnvError";
    this.feature = feature;
    this.missing = missing;
  }
}

export const DEFAULT_SUMOPOD_BASE_URL = "https://ai.sumopod.com/v1";
/** SMTP over implicit TLS, the only mode the email client supports (see email/smtp.ts). */
export const DEFAULT_SMTP_PORT = 465;
export const DEFAULT_SUMOPOD_VISION_MODEL = "gemini/gemini-3.5-flash-lite";

function readEnv(key: EnvKey): string | undefined {
  const value = process.env[key];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

function requireEnv<K extends EnvKey>(feature: string, keys: readonly K[]): Record<K, string> {
  const missing = keys.filter((key) => readEnv(key) === undefined);
  if (missing.length > 0) throw new MissingEnvError(feature, missing);

  const values = {} as Record<K, string>;
  for (const key of keys) values[key] = readEnv(key) as string;
  return values;
}

export function getDatabaseConfig() {
  const env = requireEnv("Database Neon", ["DATABASE_URL"]);
  return { url: env.DATABASE_URL };
}

export function getR2Config() {
  const env = requireEnv("Penyimpanan Cloudflare R2", [
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET_NAME",
  ]);
  return {
    accountId: env.R2_ACCOUNT_ID,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    bucketName: env.R2_BUCKET_NAME,
  };
}

export function getSumopodConfig() {
  const env = requireEnv("Pemindai struk Sumopod", ["SUMOPOD_API_KEY"]);
  return {
    apiKey: env.SUMOPOD_API_KEY,
    baseUrl: readEnv("SUMOPOD_BASE_URL") ?? DEFAULT_SUMOPOD_BASE_URL,
    model: readEnv("SUMOPOD_VISION_MODEL") ?? DEFAULT_SUMOPOD_VISION_MODEL,
  };
}

/** Public origin for absolute links (Open Graph, share text). Optional: callers fall back to the request origin. */
export function getConfiguredAppUrl(): string | undefined {
  const raw = readEnv("PUBLIC_APP_URL");
  return raw?.replace(/\/+$/, "");
}

/** Better Auth signs session cookies with this secret; shorter values are guessable. */
export const MIN_AUTH_SECRET_LENGTH = 32;

export function getAuthConfig() {
  const env = requireEnv("Login akun", ["BETTER_AUTH_SECRET"]);
  if (env.BETTER_AUTH_SECRET.length < MIN_AUTH_SECRET_LENGTH) {
    throw new MissingEnvError(
      "Login akun",
      ["BETTER_AUTH_SECRET"],
      `BETTER_AUTH_SECRET terlalu pendek (minimal ${MIN_AUTH_SECRET_LENGTH} karakter). Buat yang baru dengan \`openssl rand -base64 32\` lalu jalankan ulang server.`
    );
  }
  return {
    secret: env.BETTER_AUTH_SECRET,
    /** Optional: without it Better Auth uses the origin of each request. */
    baseURL: readEnv("BETTER_AUTH_URL")?.replace(/\/+$/, ""),
  };
}

/** All keys or none. A partly filled group is a half-finished setup, reported by name. */
function optionalGroup<K extends EnvKey>(feature: string, keys: readonly K[]): Record<K, string> | null {
  if (keys.every((key) => readEnv(key) === undefined)) return null;
  return requireEnv(feature, keys);
}

/** Google sign-in, or null when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are both empty. */
export function getGoogleConfig() {
  const env = optionalGroup("Login Google", ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]);
  return env && { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET };
}

const EMAIL_FEATURE = "Email link masuk";
export const EMAIL_ENV_KEYS = ["SMTP_HOST", "SMTP_USERNAME", "SMTP_PASSWORD", "EMAIL_FROM"] as const;

/**
 * SMTP account for magic-link emails (Sumopod SMTP in production), or null when all four keys
 * are empty. SMTP_PORT is optional and must be an implicit-TLS port, normally 465.
 */
export function getEmailConfig() {
  const env = optionalGroup(EMAIL_FEATURE, EMAIL_ENV_KEYS);
  if (!env) return null;

  const rawPort = readEnv("SMTP_PORT");
  const port = rawPort === undefined ? DEFAULT_SMTP_PORT : Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535 || port === 25 || port === 587) {
    throw new MissingEnvError(
      EMAIL_FEATURE,
      ["SMTP_PORT"],
      `SMTP_PORT "${rawPort}" tidak bisa dipakai. Pakai port SMTP dengan TLS langsung, biasanya 465 (atau kosongkan). Port 587 (STARTTLS) tidak jalan di Cloudflare Workers, dan port 25 diblokir.`
    );
  }

  const from = parseMailbox(env.EMAIL_FROM);
  if (!from) {
    throw new MissingEnvError(
      EMAIL_FEATURE,
      ["EMAIL_FROM"],
      'EMAIL_FROM harus berupa satu alamat email, mis. "BagiStruk <login@bagistruk.my.id>".'
    );
  }

  return { host: env.SMTP_HOST, port, username: env.SMTP_USERNAME, password: env.SMTP_PASSWORD, from };
}

/**
 * Cloudflare Turnstile for the magic-link form, or null when both keys are empty. The site key
 * is public and reaches the browser through the login page; the secret stays on the server.
 */
export function getTurnstileConfig() {
  const env = optionalGroup("Verifikasi Turnstile", ["TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"]);
  return env && { siteKey: env.TURNSTILE_SITE_KEY, secretKey: env.TURNSTILE_SECRET_KEY };
}
