import { MissingEnvError, getEmailConfig, getGoogleConfig, getTurnstileConfig } from "@/server/env";

export interface LoginMethods {
  google: boolean;
  /** "terminal": `next dev` without SMTP keys prints the link instead of sending it. */
  email: "smtp" | "terminal" | "off";
  /** Address the sign-in email comes from (EMAIL_FROM), so the login page can say what to search for. */
  emailSender: string | null;
  /** Public Turnstile site key when the magic-link form must carry a captcha token. */
  turnstileSiteKey: string | null;
  /** Half-finished setup worth showing on the login page, e.g. only one Google key set. */
  problems: string[];
}

function probe<T>(read: () => T, problems: string[]): T | null {
  try {
    return read();
  } catch (error) {
    if (!(error instanceof MissingEnvError)) throw error;
    problems.push(error.message);
    return null;
  }
}

/** Which sign-in buttons the login page can offer, read at request time. */
export function getLoginMethods(): LoginMethods {
  const problems: string[] = [];
  const google = probe(getGoogleConfig, problems);
  const email = probe(getEmailConfig, problems);
  const turnstile = probe(getTurnstileConfig, problems);
  return {
    google: google !== null,
    email: email ? "smtp" : process.env.NODE_ENV === "development" ? "terminal" : "off",
    emailSender: email?.from.address ?? null,
    turnstileSiteKey: turnstile?.siteKey ?? null,
    problems,
  };
}
