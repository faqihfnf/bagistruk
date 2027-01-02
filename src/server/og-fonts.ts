import { getCloudflareContext } from "@opennextjs/cloudflare";
import { resolveAppOrigin } from "./origin";
import { runsOnCloudflareWorkers } from "./runtime";

export const OG_SANS = "Plus Jakarta Sans";
export const OG_MONO = "JetBrains Mono";

interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 500 | 700 | 800;
  style: "normal";
}

/**
 * Brand fonts for Open Graph images, served from public/fonts (OFL, see the license files there).
 * They are static assets rather than imports, so they cost nothing in the Worker bundle.
 */
const FONT_FILES = [
  { name: OG_SANS, weight: 500, path: "/fonts/plus-jakarta-sans-latin-500-normal.woff" },
  { name: OG_SANS, weight: 800, path: "/fonts/plus-jakarta-sans-latin-800-normal.woff" },
  { name: OG_MONO, weight: 700, path: "/fonts/jetbrains-mono-latin-700-normal.woff" },
] as const;

interface AssetsBinding {
  fetch(input: URL): Promise<Response>;
}

async function fetchStaticAsset(path: string): Promise<Response> {
  if (runsOnCloudflareWorkers()) {
    // The ASSETS binding reads the deployed static files directly, without a request back to our own domain.
    const assets = (getCloudflareContext().env as unknown as { ASSETS?: AssetsBinding }).ASSETS;
    if (!assets) throw new Error('Binding ASSETS tidak ada di Worker; cek bagian "assets" di wrangler.jsonc.');
    return assets.fetch(new URL(path, "https://assets.invalid"));
  }
  // next dev and next start serve public/ themselves.
  return fetch(new URL(path, await resolveAppOrigin()));
}

async function fetchFonts(): Promise<OgFont[]> {
  return Promise.all(
    FONT_FILES.map(async ({ name, weight, path }) => {
      const response = await fetchStaticAsset(path);
      if (!response.ok) throw new Error(`Font ${path} gagal dimuat (status ${response.status}).`);
      return { name, weight, style: "normal" as const, data: await response.arrayBuffer() };
    })
  );
}

let cachedFonts: Promise<OgFont[]> | null = null;

/**
 * Fonts for `ImageResponse`, fetched once per isolate. When they cannot load, the image still
 * renders with the default font and the reason is logged, so a share preview never breaks on it.
 */
export async function loadOgFonts(): Promise<OgFont[]> {
  cachedFonts ??= fetchFonts();
  try {
    return await cachedFonts;
  } catch (error) {
    cachedFonts = null;
    console.error("Font gambar Open Graph gagal dimuat; memakai font bawaan.", error);
    return [];
  }
}
