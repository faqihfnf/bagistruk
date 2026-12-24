const keyFor = (slug: string) => `bagistruk:host:${slug}`;

/** The manage link also carries the token in its #fragment, so storage failures are not fatal. */
export function rememberHostToken(slug: string, token: string): void {
  try {
    localStorage.setItem(keyFor(slug), token);
  } catch (error) {
    console.warn("Token kelola tidak bisa disimpan di browser ini; simpan tautan kelola secara manual.", error);
  }
}

export function readHostToken(slug: string): string | null {
  try {
    return localStorage.getItem(keyFor(slug));
  } catch (error) {
    console.warn("localStorage tidak bisa dibaca.", error);
    return null;
  }
}

export function managePath(slug: string, token: string): string {
  return `/b/${slug}/manage#t=${encodeURIComponent(token)}`;
}

/** Reads the token from a manage link or a bare `#t=...` fragment; null when absent. */
export function tokenFromManageLink(link: string): string | null {
  const hashIndex = link.indexOf("#");
  if (hashIndex === -1) return null;
  const token = new URLSearchParams(link.slice(hashIndex + 1)).get("t")?.trim();
  return token ? token : null;
}
