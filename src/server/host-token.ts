/**
 * The host gets a random secret once; only its SHA-256 hash is stored, so a leaked database
 * row cannot be turned into a manage link.
 */

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function generateHostToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function hashHostToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function verifyHostToken(token: string, expectedHash: string): Promise<boolean> {
  const actual = await hashHostToken(token);
  if (actual.length !== expectedHash.length) return false;

  let difference = 0;
  for (let i = 0; i < actual.length; i++) {
    difference |= actual.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return difference === 0;
}
