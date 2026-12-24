import { headers } from "next/headers";
import { getConfiguredAppUrl } from "./env";

/**
 * Absolute origin for share links and Open Graph URLs. PUBLIC_APP_URL wins; otherwise the
 * request's own host, so previews still work on a fresh deploy before the variable is set.
 */
export async function resolveAppOrigin(): Promise<string> {
  const configured = getConfiguredAppUrl();
  if (configured) return configured;

  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  if (!host) throw new Error("Host header tidak ada; isi PUBLIC_APP_URL agar link bisa dibuat.");
  const forwardedProto = requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return `${forwardedProto ?? (local ? "http" : "https")}://${host}`;
}
