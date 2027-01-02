/** True inside the deployed Worker; false under `next dev`, `next start`, and tests. */
export function runsOnCloudflareWorkers(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}
