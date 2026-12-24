/**
 * Lazy environment access. Nothing here runs at import time, so `next build` and
 * `next typegen` succeed with an empty .env; each getter validates only when a request
 * actually needs that integration.
 */

export type EnvKey =
  | "DATABASE_URL"
  | "R2_ACCOUNT_ID"
  | "R2_ACCESS_KEY_ID"
  | "R2_SECRET_ACCESS_KEY"
  | "R2_BUCKET_NAME"
  | "SUMOPOD_API_KEY"
  | "SUMOPOD_BASE_URL"
  | "SUMOPOD_VISION_MODEL"
  | "PUBLIC_APP_URL";

export class MissingEnvError extends Error {
  readonly feature: string;
  readonly missing: EnvKey[];

  constructor(feature: string, missing: EnvKey[]) {
    super(
      `${feature} belum dikonfigurasi di server. Isi ${missing.join(", ")} di file .env lalu jalankan ulang server.`
    );
    this.name = "MissingEnvError";
    this.feature = feature;
    this.missing = missing;
  }
}

export const DEFAULT_SUMOPOD_BASE_URL = "https://ai.sumopod.com/v1";
export const DEFAULT_SUMOPOD_VISION_MODEL = "gemini-2.5-flash";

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
