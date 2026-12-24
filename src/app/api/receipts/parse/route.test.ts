import { beforeEach, describe, expect, it, vi } from "vitest";
import { RATE_LIMITS, clearMemoryRateLimits } from "@/server/rate-limit";
import { POST } from "./route";

const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/receipts/parse", { method: "POST", body: JSON.stringify(body) })
  );

const image = "data:image/webp;base64,UklGRg==";

function aiReply(content: unknown, status = 200) {
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }), {
    status,
  });
}

describe("POST /api/receipts/parse", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    clearMemoryRateLimits();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("returns 503 naming SUMOPOD_API_KEY when it is not configured", async () => {
    const response = await post({ imageDataUrl: image });
    const body = await response.json();
    expect(response.status).toBe(503);
    expect(body.error.missing).toEqual(["SUMOPOD_API_KEY"]);
  });

  describe("with Sumopod configured", () => {
    beforeEach(() => vi.stubEnv("SUMOPOD_API_KEY", "sk-test"));

    it("rejects payloads that are not image data URLs", async () => {
      const response = await post({ imageDataUrl: "https://example.com/struk.jpg" });
      expect(response.status).toBe(400);
    });

    it("returns the validated receipt", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          aiReply({
            merchant_name: "Kopi Kenangan",
            items: [{ name: "Kopi Susu", qty: 2, unit_price: 18000, line_total: 36000, confidence: "low" }],
            discounts: [{ label: "Promo", amount: 6000 }],
            receipt_grand_total: 30000,
          })
        )
      );

      const response = await post({ imageDataUrl: image });
      const { receipt } = await response.json();
      expect(response.status).toBe(200);
      expect(receipt.items[0].confidence).toBe("low");
      expect(receipt.discounts[0]).toEqual({ label: "Promo", amount: 6000, allocation: "proportional" });
    });

    it("answers 422 when nothing on the image could be read", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(aiReply({ items: [] })));
      const response = await post({ imageDataUrl: image });
      expect(response.status).toBe(422);
      expect((await response.json()).error.code).toBe("AI_UNREADABLE");
    });

    it("answers 502 with a key hint when Sumopod rejects the API key", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("unauthorized", { status: 401 })));
      const response = await post({ imageDataUrl: image });
      const body = await response.json();
      expect(response.status).toBe(502);
      expect(body.error.message).toContain("SUMOPOD_API_KEY");
    });

    it("answers 429 without calling Sumopod once a network has used its scans for the minute", async () => {
      const sumopod = vi.fn().mockImplementation(async () => aiReply({ items: [] }));
      vi.stubGlobal("fetch", sumopod);
      const postFrom = (ip: string) =>
        POST(
          new Request("http://localhost/api/receipts/parse", {
            method: "POST",
            headers: { "cf-connecting-ip": ip },
            body: JSON.stringify({ imageDataUrl: image }),
          })
        );

      for (let attempt = 0; attempt < RATE_LIMITS.receiptParse.limit; attempt += 1) {
        expect((await postFrom("203.0.113.9")).status).toBe(422);
      }

      const response = await postFrom("203.0.113.9");
      expect(response.status).toBe(429);
      expect(response.headers.get("Retry-After")).toBe("60");
      expect((await response.json()).error.code).toBe("RATE_LIMITED");
      expect(sumopod).toHaveBeenCalledTimes(RATE_LIMITS.receiptParse.limit);

      expect((await postFrom("198.51.100.7")).status).toBe(422);
    });

    it("answers 504 when the vision call times out", async () => {
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timeout", "TimeoutError")));
      const response = await post({ imageDataUrl: image });
      expect(response.status).toBe(504);
    });
  });
});
