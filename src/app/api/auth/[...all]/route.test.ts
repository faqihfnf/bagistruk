import { describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const secret = "test-secret-with-at-least-32-characters";

describe("/api/auth/*", () => {
  it("answers 503 in Better Auth's error shape when BETTER_AUTH_SECRET is empty", async () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "");
    const response = await POST(
      new Request("http://localhost/api/auth/sign-in/magic-link", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost" },
        body: JSON.stringify({ email: "host@example.com" }),
      })
    );
    const body = await response.json();
    expect(response.status).toBe(503);
    expect(body.code).toBe("ENV_MISSING");
    expect(body.message).toContain("BETTER_AUTH_SECRET");
  });

  it("names DATABASE_URL once the secret is set but Neon is not", async () => {
    vi.stubEnv("BETTER_AUTH_SECRET", secret);
    vi.stubEnv("DATABASE_URL", "");
    const response = await GET(new Request("http://localhost/api/auth/get-session"));
    expect(response.status).toBe(503);
    expect((await response.json()).missing).toEqual(["DATABASE_URL"]);
  });

  it("builds Better Auth lazily and reports no session without a cookie", async () => {
    vi.stubEnv("BETTER_AUTH_SECRET", secret);
    vi.stubEnv("DATABASE_URL", "postgresql://user:pass@ep-test.localtest.me/neondb");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(new Request("http://localhost/api/auth/get-session"));
    expect(response.status).toBe(200);
    expect(await response.json()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
