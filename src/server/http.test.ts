import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { MissingEnvError } from "./env";
import { HttpError, readBearerToken, readJsonBody, toErrorResponse } from "./http";

describe("toErrorResponse", () => {
  it("turns missing configuration into a 503 that lists the keys", async () => {
    const response = toErrorResponse(new MissingEnvError("Database Neon", ["DATABASE_URL"]), "test");
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      error: { code: "ENV_MISSING", missing: ["DATABASE_URL"] },
    });
  });

  it("keeps the status and code of an HttpError", async () => {
    const response = toErrorResponse(new HttpError(404, "NOT_FOUND", "Tidak ada"), "test");
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: { code: "NOT_FOUND", message: "Tidak ada" } });
  });

  it("logs unexpected errors and returns a generic 500", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = toErrorResponse(new Error("boom"), "ctx");
    expect(response.status).toBe(500);
    expect(log).toHaveBeenCalledWith("[ctx]", expect.any(Error));
  });
});

describe("readJsonBody", () => {
  const schema = z.object({ amount: z.number().int() });

  it("rejects malformed JSON with a 400 HttpError", async () => {
    const request = new Request("http://x", { method: "POST", body: "{not json" });
    await expect(readJsonBody(request, schema)).rejects.toMatchObject({ status: 400 });
  });

  it("maps schema failures to a 400 response with the field path", async () => {
    const request = new Request("http://x", { method: "POST", body: JSON.stringify({ amount: 1.5 }) });
    const error = await readJsonBody(request, schema).catch((caught: unknown) => caught);
    const response = toErrorResponse(error, "test");
    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toMatch(/^amount:/);
  });
});

describe("readBearerToken", () => {
  it("extracts the token and ignores other schemes", () => {
    const withToken = new Request("http://x", { headers: { Authorization: "Bearer abc.def" } });
    const basic = new Request("http://x", { headers: { Authorization: "Basic xyz" } });
    expect(readBearerToken(withToken)).toBe("abc.def");
    expect(readBearerToken(basic)).toBeNull();
    expect(readBearerToken(new Request("http://x"))).toBeNull();
  });
});
