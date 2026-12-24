import { beforeEach, describe, expect, it, vi } from "vitest";
import { RATE_LIMITS, clearMemoryRateLimits } from "@/server/rate-limit";
import { HttpError } from "@/server/http";

const requireSessionUser = vi.hoisted(() => vi.fn());
vi.mock("@/server/auth/session", () => ({ requireSessionUser }));

const host = (id = "user-1") => ({ id, name: "Host", email: `${id}@example.com`, image: null });

import { POST } from "./route";

const post = (body: unknown) =>
  POST(new Request("http://localhost/api/uploads", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/uploads", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    clearMemoryRateLimits();
    requireSessionUser.mockReset().mockResolvedValue(host());
  });

  const stubR2 = () => {
    vi.stubEnv("R2_ACCOUNT_ID", "account123");
    vi.stubEnv("R2_ACCESS_KEY_ID", "AKIDEXAMPLE");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "secretexample");
    vi.stubEnv("R2_BUCKET_NAME", "bagistruk-receipts");
  };

  it("lets friends upload transfer proofs without an account but not receipts or QRIS", async () => {
    stubR2();
    requireSessionUser.mockRejectedValue(new HttpError(401, "UNAUTHORIZED", "Sesi login berakhir."));

    expect((await post({ purpose: "proof", contentType: "image/webp", contentLength: 1000 })).status).toBe(200);
    expect((await post({ purpose: "receipt", contentType: "image/webp", contentLength: 1000 })).status).toBe(401);
    expect((await post({ purpose: "qris", contentType: "image/png", contentLength: 1000 })).status).toBe(401);
  });

  it("returns 503 with the missing keys when R2 is not configured", async () => {
    const response = await post({ purpose: "receipt", contentType: "image/webp", contentLength: 1000 });
    const body = await response.json();
    expect(response.status).toBe(503);
    expect(body.error.code).toBe("ENV_MISSING");
    expect(body.error.missing).toContain("R2_ACCOUNT_ID");
  });

  it("rejects unsupported formats and oversized files before signing", async () => {
    expect((await post({ purpose: "receipt", contentType: "image/gif", contentLength: 10 })).status).toBe(400);
    expect(
      (await post({ purpose: "proof", contentType: "image/jpeg", contentLength: 20 * 1024 * 1024 })).status
    ).toBe(400);
  });

  it("issues a presigned PUT URL with a purpose-scoped key", async () => {
    vi.stubEnv("R2_ACCOUNT_ID", "account123");
    vi.stubEnv("R2_ACCESS_KEY_ID", "AKIDEXAMPLE");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "secretexample");
    vi.stubEnv("R2_BUCKET_NAME", "bagistruk-receipts");

    const response = await post({ purpose: "qris", contentType: "image/png", contentLength: 2048 });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.key).toMatch(/^qris\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.png$/);
    expect(body.uploadUrl).toContain(body.key);
    expect(body.headers).toEqual({ "Content-Type": "image/png" });
  });

  it("answers 429 with Retry-After before signing once a network has used its uploads", async () => {
    vi.stubEnv("R2_ACCOUNT_ID", "account123");
    vi.stubEnv("R2_ACCESS_KEY_ID", "AKIDEXAMPLE");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "secretexample");
    vi.stubEnv("R2_BUCKET_NAME", "bagistruk-receipts");
    const postFrom = (ip: string) =>
      POST(
        new Request("http://localhost/api/uploads", {
          method: "POST",
          headers: { "cf-connecting-ip": ip },
          body: JSON.stringify({ purpose: "proof", contentType: "image/webp", contentLength: 1000 }),
        })
      );

    for (let attempt = 0; attempt < RATE_LIMITS.upload.limit; attempt += 1) {
      expect((await postFrom("203.0.113.9")).status).toBe(200);
    }

    const response = await postFrom("203.0.113.9");
    const body = await response.json();
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("60");
    expect(body.error.code).toBe("RATE_LIMITED");
    expect(body.uploadUrl).toBeUndefined();

    expect((await postFrom("198.51.100.7")).status).toBe(200);
  });
});
