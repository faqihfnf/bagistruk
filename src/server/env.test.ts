import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SUMOPOD_BASE_URL,
  DEFAULT_SUMOPOD_VISION_MODEL,
  MissingEnvError,
  getAuthConfig,
  getConfiguredAppUrl,
  getDatabaseConfig,
  getEmailConfig,
  getGoogleConfig,
  getR2Config,
  getSumopodConfig,
  getTurnstileConfig,
} from "./env";

afterEach(() => vi.unstubAllEnvs());

describe("lazy env accessors", () => {
  it("names every missing R2 key in one error", () => {
    vi.stubEnv("R2_ACCOUNT_ID", "acc");
    vi.stubEnv("R2_ACCESS_KEY_ID", "");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "   ");
    vi.stubEnv("R2_BUCKET_NAME", "bucket");

    try {
      getR2Config();
      expect.unreachable("getR2Config should throw");
    } catch (error) {
      expect(error).toBeInstanceOf(MissingEnvError);
      expect((error as MissingEnvError).missing).toEqual(["R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"]);
      expect((error as MissingEnvError).message).toContain("R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY");
    }
  });

  it("reads DATABASE_URL only when called", () => {
    vi.stubEnv("DATABASE_URL", "");
    expect(() => getDatabaseConfig()).toThrow(MissingEnvError);

    vi.stubEnv("DATABASE_URL", "postgresql://example");
    expect(getDatabaseConfig()).toEqual({ url: "postgresql://example" });
  });

  it("falls back to the default Sumopod base URL and model", () => {
    vi.stubEnv("SUMOPOD_API_KEY", "sk-test");
    vi.stubEnv("SUMOPOD_BASE_URL", "");
    vi.stubEnv("SUMOPOD_VISION_MODEL", "");

    expect(getSumopodConfig()).toEqual({
      apiKey: "sk-test",
      baseUrl: DEFAULT_SUMOPOD_BASE_URL,
      model: DEFAULT_SUMOPOD_VISION_MODEL,
    });
  });

  it("trims trailing slashes from PUBLIC_APP_URL and treats empty as unset", () => {
    vi.stubEnv("PUBLIC_APP_URL", "https://bagistruk.example/");
    expect(getConfiguredAppUrl()).toBe("https://bagistruk.example");

    vi.stubEnv("PUBLIC_APP_URL", "");
    expect(getConfiguredAppUrl()).toBeUndefined();
  });
});

describe("auth env accessors", () => {
  const secret = "s".repeat(32);

  it("requires a BETTER_AUTH_SECRET of at least 32 characters", () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "");
    expect(() => getAuthConfig()).toThrow(MissingEnvError);

    vi.stubEnv("BETTER_AUTH_SECRET", "too-short");
    expect(() => getAuthConfig()).toThrow(/terlalu pendek/);

    vi.stubEnv("BETTER_AUTH_SECRET", secret);
    vi.stubEnv("BETTER_AUTH_URL", "https://bagistruk.example/");
    expect(getAuthConfig()).toEqual({ secret, baseURL: "https://bagistruk.example" });
  });

  it("leaves BETTER_AUTH_URL optional so Better Auth can use the request origin", () => {
    vi.stubEnv("BETTER_AUTH_SECRET", secret);
    vi.stubEnv("BETTER_AUTH_URL", "");
    expect(getAuthConfig().baseURL).toBeUndefined();
  });

  it("treats Google and email login as off when both keys are empty", () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
    for (const key of ["SMTP_HOST", "SMTP_PORT", "SMTP_USERNAME", "SMTP_PASSWORD", "EMAIL_FROM"]) vi.stubEnv(key, "");
    expect(getGoogleConfig()).toBeNull();
    expect(getEmailConfig()).toBeNull();
  });

  it("names the missing half when only one key of a pair is set", () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "client-id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
    try {
      getGoogleConfig();
      expect.unreachable("getGoogleConfig should throw");
    } catch (error) {
      expect((error as MissingEnvError).missing).toEqual(["GOOGLE_CLIENT_SECRET"]);
    }

    vi.stubEnv("SMTP_HOST", "smtp.sumopod.test");
    vi.stubEnv("SMTP_USERNAME", "");
    vi.stubEnv("SMTP_PASSWORD", "");
    vi.stubEnv("EMAIL_FROM", "");
    try {
      getEmailConfig();
      expect.unreachable("getEmailConfig should throw");
    } catch (error) {
      expect((error as MissingEnvError).missing).toEqual(["SMTP_USERNAME", "SMTP_PASSWORD", "EMAIL_FROM"]);
    }
  });

  it("reads the SMTP account, defaulting to implicit TLS on port 465", () => {
    vi.stubEnv("SMTP_HOST", "smtp.sumopod.test");
    vi.stubEnv("SMTP_PORT", "");
    vi.stubEnv("SMTP_USERNAME", "login@bagistruk.example");
    vi.stubEnv("SMTP_PASSWORD", "rahasia");
    vi.stubEnv("EMAIL_FROM", "BagiStruk <login@bagistruk.example>");
    expect(getEmailConfig()).toEqual({
      host: "smtp.sumopod.test",
      port: 465,
      username: "login@bagistruk.example",
      password: "rahasia",
      from: { name: "BagiStruk", address: "login@bagistruk.example" },
    });

    vi.stubEnv("SMTP_PORT", "2465");
    expect(getEmailConfig()?.port).toBe(2465);
  });

  it("rejects STARTTLS and blocked ports, a non-numeric port, and a sender that is not one address", () => {
    vi.stubEnv("SMTP_HOST", "smtp.sumopod.test");
    vi.stubEnv("SMTP_USERNAME", "login@bagistruk.example");
    vi.stubEnv("SMTP_PASSWORD", "rahasia");
    vi.stubEnv("EMAIL_FROM", "login@bagistruk.example");
    for (const port of ["25", "587", "smtp", "70000"]) {
      vi.stubEnv("SMTP_PORT", port);
      expect(() => getEmailConfig()).toThrow(/SMTP_PORT/);
    }

    vi.stubEnv("SMTP_PORT", "");
    vi.stubEnv("EMAIL_FROM", "BagiStruk");
    expect(() => getEmailConfig()).toThrow(/EMAIL_FROM/);
  });

  it("keeps Turnstile off until both keys are set", () => {
    vi.stubEnv("TURNSTILE_SITE_KEY", "");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    expect(getTurnstileConfig()).toBeNull();

    vi.stubEnv("TURNSTILE_SITE_KEY", "0x4AAAAAAA-site");
    try {
      getTurnstileConfig();
      expect.unreachable("getTurnstileConfig should throw");
    } catch (error) {
      expect(error).toBeInstanceOf(MissingEnvError);
      expect((error as MissingEnvError).missing).toEqual(["TURNSTILE_SECRET_KEY"]);
    }

    vi.stubEnv("TURNSTILE_SECRET_KEY", "0x4AAAAAAA-secret");
    expect(getTurnstileConfig()).toEqual({ siteKey: "0x4AAAAAAA-site", secretKey: "0x4AAAAAAA-secret" });
  });
});
