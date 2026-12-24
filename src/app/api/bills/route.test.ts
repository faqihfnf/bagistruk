import { beforeEach, describe, expect, it, vi } from "vitest";
import { validBillPayload } from "@/server/bills/fixtures";
import { POST } from "./route";

const post = (body: unknown) =>
  POST(new Request("http://localhost/api/bills", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/bills", () => {
  beforeEach(() => vi.unstubAllEnvs());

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
