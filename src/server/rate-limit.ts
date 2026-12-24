import { getCloudflareContext } from "@opennextjs/cloudflare";
import { HttpError } from "./http";

/**
 * Per-client request limits for the endpoints that cost money: every receipt scan is a paid
 * Sumopod Vision call, and every upload URL lets a browser write up to 10 MB into R2.
 *
 * On Cloudflare the counters live in Workers Rate Limiting bindings declared in wrangler.jsonc
 * (rate-limit.test.ts keeps those numbers in step with RATE_LIMITS). Cloudflare documents them as
 * approximate and counted separately in each Cloudflare location. Outside Workers (`next dev`,
 * `next start`, Vitest) a fixed-window counter in process memory applies the same numbers.
 */

export interface RateLimitPolicy {
  /** Binding name in wrangler.jsonc `ratelimits`. */
  binding: string;
  limit: number;
  /** Workers Rate Limiting only accepts 10 or 60 second windows. */
  periodSeconds: 10 | 60;
  message: string;
}

export const RATE_LIMITS = {
  receiptParse: {
    binding: "RECEIPT_PARSE_RATE_LIMITER",
    limit: 5,
    periodSeconds: 60,
    message: "Terlalu banyak pemindaian struk dalam satu menit. Tunggu 1 menit lalu coba lagi, atau isi manual.",
  },
  // Generous on purpose: a whole table on the same restaurant Wi-Fi may upload transfer proofs at once.
  upload: {
    binding: "UPLOAD_RATE_LIMITER",
    limit: 20,
    periodSeconds: 60,
    message: "Terlalu banyak unggahan gambar dari jaringanmu. Tunggu 1 menit lalu coba lagi.",
  },
} as const satisfies Record<string, RateLimitPolicy>;

interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

function isRateLimitBinding(value: unknown): value is RateLimitBinding {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { limit?: unknown }).limit === "function"
  );
}

const MAX_KEY_LENGTH = 100;

/** First 64 bits of an IPv6 address, or null when it does not parse. */
function ipv6Prefix64(address: string): string | null {
  const halves = address.toLowerCase().split("%")[0].split("::");
  if (halves.length > 2) return null;

  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const gap = 8 - head.length - tail.length;
  if (halves.length === 1 ? gap !== 0 : gap < 1) return null;

  const groups = [...head, ...Array<string>(halves.length === 2 ? gap : 0).fill("0"), ...tail];
  if (!groups.every((group) => /^[0-9a-f]{1,4}$/.test(group))) return null;

  return `${groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":")}::/64`;
}

/**
 * Identifies the caller by IP. On Cloudflare `cf-connecting-ip` is set by the edge and cannot be
 * forged; `x-forwarded-for` is only read off Workers, where Next.js fills it from the socket.
 * IPv6 clients usually own a whole /64, so they are counted per /64 rather than per address.
 */
export function clientKey(request: Request): string {
  const ip =
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) return "unknown";

  const mappedIpv4 = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip);
  if (mappedIpv4) return mappedIpv4[1];
  if (ip.includes(":")) return ipv6Prefix64(ip) ?? ip.slice(0, MAX_KEY_LENGTH);
  return ip.slice(0, MAX_KEY_LENGTH);
}

interface MemoryWindow {
  count: number;
  resetAt: number;
}

const MAX_TRACKED_WINDOWS = 5_000;
const memoryWindows = new Map<string, MemoryWindow>();

function consumeInMemory(policy: RateLimitPolicy, key: string): boolean {
  const now = Date.now();
  const id = `${policy.binding}:${key}`;
  const current = memoryWindows.get(id);

  if (current && current.resetAt > now) {
    if (current.count >= policy.limit) return false;
    current.count += 1;
    return true;
  }

  if (memoryWindows.size >= MAX_TRACKED_WINDOWS) {
    for (const [windowId, window] of memoryWindows) {
      if (window.resetAt <= now) memoryWindows.delete(windowId);
    }
    // Still full means many live clients; dropping the oldest windows is the lesser harm.
    for (const windowId of memoryWindows.keys()) {
      if (memoryWindows.size < MAX_TRACKED_WINDOWS) break;
      memoryWindows.delete(windowId);
    }
  }
  memoryWindows.set(id, { count: 1, resetAt: now + policy.periodSeconds * 1000 });
  return true;
}

/** Test hook: forget every in-memory window. */
export function clearMemoryRateLimits(): void {
  memoryWindows.clear();
}

function runsOnCloudflareWorkers(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}

const reportedMissingBindings = new Set<string>();

async function consume(policy: RateLimitPolicy, key: string): Promise<boolean> {
  if (!runsOnCloudflareWorkers()) return consumeInMemory(policy, key);

  const env = getCloudflareContext().env as unknown as Record<string, unknown>;
  const binding = env[policy.binding];
  if (!isRateLimitBinding(binding)) {
    if (!reportedMissingBindings.has(policy.binding)) {
      reportedMissingBindings.add(policy.binding);
      console.error(
        `[rate-limit] Binding ${policy.binding} tidak ada di Worker. Tambahkan ke "ratelimits" di wrangler.jsonc; sementara batas dihitung per isolate.`
      );
    }
    return consumeInMemory(policy, key);
  }

  try {
    const { success } = await binding.limit({ key });
    return success;
  } catch (error) {
    // A broken limiter must not lock every host out of scanning; fall back to the local count.
    console.error(`[rate-limit] ${policy.binding}.limit() gagal; memakai hitungan per isolate.`, error);
    return consumeInMemory(policy, key);
  }
}

/**
 * Throws a 429 HttpError with Retry-After when the caller has used up the policy's window.
 * `key` overrides the IP, e.g. `user:<id>` for signed-in calls, so a shared network is not one bucket.
 */
export async function enforceRateLimit(request: Request, policy: RateLimitPolicy, key?: string): Promise<void> {
  if (await consume(policy, key ?? clientKey(request))) return;

  throw new HttpError(429, "RATE_LIMITED", policy.message, {
    headers: { "Retry-After": String(policy.periodSeconds) },
  });
}
