import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { captcha, magicLink } from "better-auth/plugins";
import { getDb } from "@/db/client";
import { account, session, user, verification } from "@/db/schema";
import { getAuthConfig, getGoogleConfig, getTurnstileConfig } from "@/server/env";
import { sendMagicLinkEmail } from "./email";
import { MAGIC_LINK_TTL_MINUTES } from "./magic-link-email";

type AuthConfig = ReturnType<typeof getAuthConfig>;
type GoogleConfig = ReturnType<typeof getGoogleConfig>;
type TurnstileConfig = ReturnType<typeof getTurnstileConfig>;

/**
 * Only the request that sends an email needs a captcha: it costs SMTP credit and can flood
 * someone else's inbox. Google sign-in is left alone; Google runs its own checks.
 */
const CAPTCHA_ENDPOINTS = ["/sign-in/magic-link"];

function createAuth(config: AuthConfig, google: GoogleConfig, turnstile: TurnstileConfig) {
  if (!turnstile && process.env.NODE_ENV === "production") {
    console.warn(
      "[auth] TURNSTILE_SITE_KEY dan TURNSTILE_SECRET_KEY kosong: form link masuk tidak dilindungi Turnstile."
    );
  }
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
      // The browser sends the widget token as `x-captcha-response`. No hostname or action check:
      // the site key is already bound to its domains, and Cloudflare's test keys report example.com.
      ...(turnstile
        ? [captcha({ provider: "cloudflare-turnstile", secretKey: turnstile.secretKey, endpoints: CAPTCHA_ENDPOINTS })]
        : []),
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
  const turnstile = getTurnstileConfig();
  const key = JSON.stringify([config, google, turnstile, process.env.DATABASE_URL]);
  if (!cached || cached.key !== key) cached = { key, auth: createAuth(config, google, turnstile) };
  return cached.auth;
}
