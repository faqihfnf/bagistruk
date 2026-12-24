import { readFileSync } from "node:fs";
import ts from "typescript";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getCloudflareContext = vi.hoisted(() => vi.fn());
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext }));

import {
  RATE_LIMITS,
  clearMemoryRateLimits,
  clientKey,
  enforceRateLimit,
  type RateLimitPolicy,
} from "./rate-limit";

const policy: RateLimitPolicy = {
  binding: "TEST_RATE_LIMITER",
  limit: 2,
  periodSeconds: 10,
  message: "Tunggu sebentar.",
};

const from = (headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/test", { method: "POST", headers });

const limited = { status: 429, code: "RATE_LIMITED", headers: { "Retry-After": "10" } };

beforeEach(() => clearMemoryRateLimits());

describe("clientKey", () => {
  it("prefers the Cloudflare edge header over x-forwarded-for", () => {
    const request = from({ "cf-connecting-ip": "203.0.113.9", "x-forwarded-for": "198.51.100.1" });
    expect(clientKey(request)).toBe("203.0.113.9");
  });

  it("falls back to the first x-forwarded-for entry, then to a shared bucket", () => {
    expect(clientKey(from({ "x-forwarded-for": "198.51.100.1, 10.0.0.1" }))).toBe("198.51.100.1");
    expect(clientKey(from())).toBe("unknown");
  });

  it("counts IPv6 clients per /64 so rotating addresses inside one network does not help", () => {
    const key = clientKey(from({ "cf-connecting-ip": "2001:db8:abcd:12:1:2:3:4" }));
    expect(key).toBe("2001:db8:abcd:12::/64");
    expect(clientKey(from({ "cf-connecting-ip": "2001:0DB8:ABCD:0012::ffff" }))).toBe(key);
    expect(clientKey(from({ "cf-connecting-ip": "2001:db8::1" }))).toBe("2001:db8:0:0::/64");
    expect(clientKey(from({ "cf-connecting-ip": "::1" }))).toBe("0:0:0:0::/64");
  });

  it("unwraps IPv4-mapped IPv6 and keeps unparseable values as they are", () => {
    expect(clientKey(from({ "cf-connecting-ip": "::ffff:203.0.113.9" }))).toBe("203.0.113.9");
    expect(clientKey(from({ "cf-connecting-ip": "zz::1" }))).toBe("zz::1");
  });
});

describe("enforceRateLimit outside Workers", () => {
  it("allows `limit` requests per window, then answers 429 with Retry-After", async () => {
    const request = from({ "cf-connecting-ip": "203.0.113.9" });
    await expect(enforceRateLimit(request, policy)).resolves.toBeUndefined();
    await expect(enforceRateLimit(request, policy)).resolves.toBeUndefined();
    await expect(enforceRateLimit(request, policy)).rejects.toMatchObject({
      ...limited,
      message: policy.message,
    });
  });

  it("keeps separate budgets per client and per policy", async () => {
    const first = from({ "cf-connecting-ip": "203.0.113.9" });
    await enforceRateLimit(first, policy);
    await enforceRateLimit(first, policy);

    await expect(enforceRateLimit(from({ "cf-connecting-ip": "203.0.113.10" }), policy)).resolves.toBeUndefined();
    await expect(
      enforceRateLimit(first, { ...policy, binding: "OTHER_RATE_LIMITER" })
    ).resolves.toBeUndefined();
  });

  it("opens a fresh window once the period has passed", async () => {
    vi.useFakeTimers();
    try {
      const request = from({ "cf-connecting-ip": "203.0.113.9" });
      await enforceRateLimit(request, policy);
      await enforceRateLimit(request, policy);
      await expect(enforceRateLimit(request, policy)).rejects.toMatchObject(limited);

      vi.advanceTimersByTime(10_000);
      await expect(enforceRateLimit(request, policy)).resolves.toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it("never asks for the Cloudflare context", async () => {
    await enforceRateLimit(from(), policy);
    expect(getCloudflareContext).not.toHaveBeenCalled();
  });
});

describe("enforceRateLimit on Cloudflare Workers", () => {
  beforeEach(() => vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" }));

  it("asks the binding with the client key and answers 429 when it refuses", async () => {
    const limit = vi
      .fn()
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ success: false });
    getCloudflareContext.mockReturnValue({ env: { TEST_RATE_LIMITER: { limit } } });

    const request = from({ "cf-connecting-ip": "203.0.113.9" });
    await expect(enforceRateLimit(request, policy)).resolves.toBeUndefined();
    await expect(enforceRateLimit(request, policy)).rejects.toMatchObject(limited);
    expect(limit).toHaveBeenCalledWith({ key: "203.0.113.9" });
  });

  it("reports a missing binding once and still limits per isolate", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    getCloudflareContext.mockReturnValue({ env: {} });
    const missing = { ...policy, binding: "MISSING_RATE_LIMITER" };

    const request = from({ "cf-connecting-ip": "203.0.113.9" });
    await enforceRateLimit(request, missing);
    await enforceRateLimit(request, missing);
    await expect(enforceRateLimit(request, missing)).rejects.toMatchObject(limited);

    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0][0])).toContain("MISSING_RATE_LIMITER");
  });

  it("logs a failing binding and falls back to the local count instead of blocking", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const limit = vi.fn().mockRejectedValue(new Error("limiter unavailable"));
    getCloudflareContext.mockReturnValue({ env: { TEST_RATE_LIMITER: { limit } } });

    const request = from({ "cf-connecting-ip": "203.0.113.9" });
    await expect(enforceRateLimit(request, policy)).resolves.toBeUndefined();
    await enforceRateLimit(request, policy);
    await expect(enforceRateLimit(request, policy)).rejects.toMatchObject(limited);
    expect(error).toHaveBeenCalledTimes(3);
  });
});

describe("wrangler.jsonc", () => {
  it("declares every policy with the same limit and period, each in its own namespace", () => {
    const text = readFileSync(new URL("../../wrangler.jsonc", import.meta.url), "utf8");
    const { config, error } = ts.parseConfigFileTextToJson("wrangler.jsonc", text);
    expect(error).toBeUndefined();

    const declared = config.ratelimits as {
      name: string;
      namespace_id: string;
      simple: { limit: number; period: number };
    }[];

    for (const rule of Object.values(RATE_LIMITS)) {
      const entry = declared.find((binding) => binding.name === rule.binding);
      expect(entry, rule.binding).toBeDefined();
      expect(entry?.simple).toEqual({ limit: rule.limit, period: rule.periodSeconds });
      expect(entry?.namespace_id).toMatch(/^[1-9]\d*$/);
    }

    const namespaces = declared.map((binding) => binding.namespace_id);
    expect(new Set(namespaces).size).toBe(namespaces.length);
  });
});
