import { APIError } from "better-auth/api";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendMagicLinkEmail } from "./email";

const link = "https://bagistruk.example/api/auth/magic-link/verify?token=abc&callbackURL=%2Fdashboard";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

async function rejection(promise: Promise<unknown>): Promise<APIError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(APIError);
    return error as APIError;
  }
  throw new Error("expected sendMagicLinkEmail to reject");
}

describe("sendMagicLinkEmail", () => {
  it("posts the link to Resend with the configured sender", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "BagiStruk <login@bagistruk.example>");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "email_1" })));
    vi.stubGlobal("fetch", fetchMock);

    await sendMagicLinkEmail("host@example.com", link);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_test");
    const body = JSON.parse(init.body as string);
    expect(body.from).toBe("BagiStruk <login@bagistruk.example>");
    expect(body.to).toEqual(["host@example.com"]);
    expect(body.text).toContain(link);
    expect(body.html).toContain(link.replaceAll("&", "&amp;"));
  });

  it("turns a rejected API key into a message that names the setting to check", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_wrong");
    vi.stubEnv("EMAIL_FROM", "login@bagistruk.example");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("invalid key", { status: 401 })));

    const error = await rejection(sendMagicLinkEmail("host@example.com", link));
    expect(error.statusCode).toBe(502);
    expect(error.message).toContain("RESEND_API_KEY");
  });

  it("answers 503 naming both keys when email is not configured outside development", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_FROM", "");

    const error = await rejection(sendMagicLinkEmail("host@example.com", link));
    expect(error.statusCode).toBe(503);
    expect(error.message).toContain("RESEND_API_KEY, EMAIL_FROM");
  });

  it("prints the link to the terminal in next dev when email is not configured", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_FROM", "");
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await sendMagicLinkEmail("host@example.com", link);
    expect(String(info.mock.calls[0][0])).toContain(link);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
