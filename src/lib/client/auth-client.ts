"use client";

import { magicLinkClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/** Browser client for /api/auth; the base URL is the page's own origin. */
export const authClient = createAuthClient({ plugins: [magicLinkClient()] });

/** Message from a Better Auth client error, falling back to a status-based hint. */
export function authErrorMessage(error: { message?: string; status?: number } | null | undefined): string {
  if (error?.message) return error.message;
  if (error?.status === 429) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  return `Login gagal${error?.status ? ` (status ${error.status})` : ""}. Coba lagi.`;
}
