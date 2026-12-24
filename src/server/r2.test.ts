import { beforeEach, describe, expect, it, vi } from "vitest";
import { MissingEnvError } from "./env";
import { createUploadUrl, createViewUrl, deleteObject } from "./r2";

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

describe("R2 delete", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends a signed DELETE for the object and accepts one that is already gone", async () => {
    stubR2Env();
    const fetchMock = vi.fn(async () => new Response(null, { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);

    await deleteObject("proofs/2026/12/p.webp");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(new URL(url).pathname).toBe("/bagistruk-receipts/proofs/2026/12/p.webp");
    expect(init.method).toBe("DELETE");
    expect(new Headers(init.headers).get("authorization")).toContain("AWS4-HMAC-SHA256");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("throws when R2 refuses, so the caller can report what is left", async () => {
    stubR2Env();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 403 })));
    await expect(deleteObject("receipts/r.webp")).rejects.toThrow("status 403");
  });
});
