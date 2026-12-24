import { beforeEach, describe, expect, it, vi } from "vitest";
import { validBillPayload } from "@/server/bills/fixtures";
import { HttpError } from "@/server/http";

const requireSessionUser = vi.hoisted(() => vi.fn());
vi.mock("@/server/auth/session", () => ({ requireSessionUser }));

import { POST } from "./route";

const post = (body: unknown) =>
  POST(new Request("http://localhost/api/bills", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/bills", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    requireSessionUser.mockReset().mockResolvedValue({ id: "user-1", name: "Host", email: "h@example.com", image: null });
  });

  it("answers 401 before reading the bill when nobody is signed in", async () => {
    requireSessionUser.mockRejectedValue(new HttpError(401, "UNAUTHORIZED", "Sesi login berakhir."));
    const response = await post(validBillPayload());
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("UNAUTHORIZED");
  });

  it("returns 503 naming DATABASE_URL when Neon is not configured", async () => {
    const response = await post(validBillPayload());
    const body = await response.json();
    expect(response.status).toBe(503);
    expect(body.error.missing).toEqual(["DATABASE_URL"]);
  });

  it("validates before touching the database", async () => {
    const payload = validBillPayload();
    payload.participants = [];
    const response = await post(payload);
    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toContain("Minimal satu peserta");
  });
});
