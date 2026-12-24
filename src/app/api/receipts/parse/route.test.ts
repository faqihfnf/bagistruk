import { beforeEach, describe, expect, it, vi } from "vitest";
import { RATE_LIMITS, clearMemoryRateLimits } from "@/server/rate-limit";
import { HttpError } from "@/server/http";

const requireSessionUser = vi.hoisted(() => vi.fn());
vi.mock("@/server/auth/session", () => ({ requireSessionUser }));
const quota = vi.hoisted(() => ({ reserveScan: vi.fn(), refundScan: vi.fn() }));
vi.mock("@/server/account/service", () => quota);

const host = (id = "user-1") => ({ id, name: "Host", email: `${id}@example.com`, image: null });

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
    requireSessionUser.mockReset().mockResolvedValue(host());
    quota.reserveScan.mockReset().mockResolvedValue("scan-1");
    quota.refundScan.mockReset().mockResolvedValue(undefined);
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

    it("answers 401 without calling Sumopod when nobody is signed in", async () => {
      const sumopod = vi.fn();
      vi.stubGlobal("fetch", sumopod);
      requireSessionUser.mockRejectedValue(new HttpError(401, "UNAUTHORIZED", "Sesi login berakhir."));

      const response = await post({ imageDataUrl: image });
      expect(response.status).toBe(401);
      expect(sumopod).not.toHaveBeenCalled();
    });

    it("rejects payloads that are not image data URLs without using the quota", async () => {
      const response = await post({ imageDataUrl: "https://example.com/struk.jpg" });
      expect(response.status).toBe(400);
      expect(quota.reserveScan).not.toHaveBeenCalled();
    });

    it("answers 429 without calling Sumopod once the monthly quota is used up", async () => {
      const sumopod = vi.fn();
      vi.stubGlobal("fetch", sumopod);
      quota.reserveScan.mockRejectedValue(
        new HttpError(429, "QUOTA_EXCEEDED", "Kuota 20 scan AI bulan ini sudah habis.", { headers: { "Retry-After": "3600" } })
      );

      const response = await post({ imageDataUrl: image });
      expect(response.status).toBe(429);
      expect(response.headers.get("Retry-After")).toBe("3600");
      expect((await response.json()).error.code).toBe("QUOTA_EXCEEDED");
      expect(sumopod).not.toHaveBeenCalled();
      expect(quota.reserveScan).toHaveBeenCalledWith("user-1");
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
      expect(quota.refundScan).not.toHaveBeenCalled();
    });

    it("answers 422 when nothing on the image could be read, and gives the scan back", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(aiReply({ items: [] })));
      const response = await post({ imageDataUrl: image });
      expect(response.status).toBe(422);
      expect((await response.json()).error.code).toBe("AI_UNREADABLE");
      expect(quota.refundScan).toHaveBeenCalledWith("scan-1");
    });

    it("answers 502 with a key hint when Sumopod rejects the API key", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("unauthorized", { status: 401 })));
      const response = await post({ imageDataUrl: image });
      const body = await response.json();
      expect(response.status).toBe(502);
      expect(body.error.message).toContain("SUMOPOD_API_KEY");
    });

    it("answers 429 without calling Sumopod once an account has used its scans for the minute", async () => {
      const sumopod = vi.fn().mockImplementation(async () => aiReply({ items: [] }));
      vi.stubGlobal("fetch", sumopod);
      // Same network for everyone: the budget follows the account, not the IP.
      const postFrom = (userId: string) => {
        requireSessionUser.mockResolvedValue(host(userId));
        return POST(
          new Request("http://localhost/api/receipts/parse", {
            method: "POST",
            headers: { "cf-connecting-ip": "203.0.113.9" },
            body: JSON.stringify({ imageDataUrl: image }),
          })
        );
      };

      for (let attempt = 0; attempt < RATE_LIMITS.receiptParse.limit; attempt += 1) {
        expect((await postFrom("user-1")).status).toBe(422);
      }

      const response = await postFrom("user-1");
      expect(response.status).toBe(429);
      expect(response.headers.get("Retry-After")).toBe("60");
      expect((await response.json()).error.code).toBe("RATE_LIMITED");
      expect(sumopod).toHaveBeenCalledTimes(RATE_LIMITS.receiptParse.limit);

      expect((await postFrom("user-2")).status).toBe(422);
    });

    it("answers 504 when the vision call times out", async () => {
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timeout", "TimeoutError")));
      const response = await post({ imageDataUrl: image });
      expect(response.status).toBe(504);
      expect(quota.refundScan).toHaveBeenCalledWith("scan-1");
    });
  });
});
