export const DEFAULT_AFTER_LOGIN = "/dashboard";

/**
 * Where to go after login. Only same-site paths are accepted: anything that could leave the
 * site (`//evil.example`, `https://…`, `/\evil`) falls back to the dashboard.
 */
export function safeNextPath(value: string | null | undefined, fallback = DEFAULT_AFTER_LOGIN): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  // Control characters (tab, newline) are stripped by URL parsers and can smuggle a host in.
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  return value;
}

export function loginPath(next: string): string {
  const target = safeNextPath(next);
  return target === DEFAULT_AFTER_LOGIN ? "/login" : `/login?next=${encodeURIComponent(target)}`;
}

/** First value of a search param, as Next.js hands them over as string | string[]. */
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
