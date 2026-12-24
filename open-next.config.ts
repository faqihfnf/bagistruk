import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Bill pages are rendered per request from Neon, and nothing uses ISR revalidation,
// so prerendered output is served read-only from Workers static assets (no extra bucket).
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
