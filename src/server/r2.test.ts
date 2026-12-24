import { beforeEach, describe, expect, it, vi } from "vitest";
import { MissingEnvError } from "./env";
import { createUploadUrl, createViewUrl } from "./r2";

function stubR2Env() {
  vi.stubEnv("R2_ACCOUNT_ID", "account123");
  vi.stubEnv("R2_ACCESS_KEY_ID", "AKIDEXAMPLE");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "secretexample");
  vi.stubEnv("R2_BUCKET_NAME", "bagistruk-receipts");
}

describe("R2 presigned URLs", () => {
  beforeEach(() => vi.unstubAllEnvs());

  it("signs uploads offline with type and size locked into the signature", async () => {
    stubR2Env();
    const { url, expiresIn } = await createUploadUrl({
      key: "receipts/2026/12/abc.webp",
      contentType: "image/webp",
      contentLength: 123_456,
    });
    const parsed = new URL(url);

    expect(parsed.host).toBe("account123.r2.cloudflarestorage.com");
    expect(parsed.pathname).toBe("/bagistruk-receipts/receipts/2026/12/abc.webp");
    expect(parsed.searchParams.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host");
    expect(parsed.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(parsed.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
    expect(expiresIn).toBe(300);
  });

  it("creates private read URLs that expire", async () => {
    stubR2Env();
    const parsed = new URL(await createViewUrl("proofs/2026/12/abc.jpg"));
    expect(parsed.searchParams.get("X-Amz-SignedHeaders")).toBe("host");
    expect(Number(parsed.searchParams.get("X-Amz-Expires"))).toBeGreaterThan(0);
  });

  it("reports missing credentials instead of signing with empty keys", async () => {
    await expect(createViewUrl("receipts/x.webp")).rejects.toBeInstanceOf(MissingEnvError);
  });
});
