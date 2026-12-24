import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const post = (body: unknown) =>
  POST(new Request("http://localhost/api/uploads", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/uploads", () => {
  beforeEach(() => vi.unstubAllEnvs());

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
});
