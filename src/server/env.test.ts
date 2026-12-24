import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SUMOPOD_BASE_URL,
  DEFAULT_SUMOPOD_VISION_MODEL,
  MissingEnvError,
  getConfiguredAppUrl,
  getDatabaseConfig,
  getR2Config,
  getSumopodConfig,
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
