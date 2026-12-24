import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins";
import { getDb } from "@/db/client";
import { account, session, user, verification } from "@/db/schema";
import { getAuthConfig, getGoogleConfig } from "@/server/env";
import { MAGIC_LINK_TTL_MINUTES, sendMagicLinkEmail } from "./email";

type AuthConfig = ReturnType<typeof getAuthConfig>;
type GoogleConfig = ReturnType<typeof getGoogleConfig>;

function createAuth(config: AuthConfig, google: GoogleConfig) {
  return betterAuth({
    appName: "BagiStruk",
    secret: config.secret,
    baseURL: config.baseURL,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    socialProviders: google
      ? { google: { clientId: google.clientId, clientSecret: google.clientSecret, prompt: "select_account" } }
      : undefined,
    session: {
      // A signed copy of the session in a cookie spares Neon a query on most page loads.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    advanced: {
      // Lets Better Auth's own sign-in rate limit tell visitors apart: Cloudflare sets
      // cf-connecting-ip, Next.js fills x-forwarded-for under `next dev` / `next start`.
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
    },
    plugins: [
      magicLink({
        expiresIn: MAGIC_LINK_TTL_MINUTES * 60,
        storeToken: "hashed",
        sendMagicLink: ({ email, url }) => sendMagicLinkEmail(email, url),
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let cached: { key: string; auth: Auth } | undefined;

/**
 * Better Auth is built on the first request that needs it, never at import time, so
 * `next build` works with an empty .env. Missing keys surface as MissingEnvError (503).
 */
export function getAuth(): Auth {
  const config = getAuthConfig();
  const google = getGoogleConfig();
  const key = JSON.stringify([config, google, process.env.DATABASE_URL]);
  if (!cached || cached.key !== key) cached = { key, auth: createAuth(config, google) };
  return cached.auth;
}
