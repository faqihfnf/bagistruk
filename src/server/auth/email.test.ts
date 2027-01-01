import { APIError } from "better-auth/api";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SmtpError, type SmtpSendOptions } from "@/server/email/smtp";
import { sendMagicLinkEmail } from "./email";

const sendSmtpMail = vi.hoisted(() => vi.fn<(options: SmtpSendOptions) => Promise<void>>());
vi.mock("@/server/email/smtp", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/email/smtp")>()),
  sendSmtpMail,
}));

const link = "https://bagistruk.example/api/auth/magic-link/verify?token=abc&callbackURL=%2Fdashboard";

function configureSmtp() {
  vi.stubEnv("SMTP_HOST", "smtp.sumopod.test");
  vi.stubEnv("SMTP_PORT", "");
  vi.stubEnv("SMTP_USERNAME", "login@bagistruk.example");
  vi.stubEnv("SMTP_PASSWORD", "rahasia");
  vi.stubEnv("EMAIL_FROM", "BagiStruk <login@bagistruk.example>");
}

function clearSmtp() {
  for (const key of ["SMTP_HOST", "SMTP_PORT", "SMTP_USERNAME", "SMTP_PASSWORD", "EMAIL_FROM"]) vi.stubEnv(key, "");
}

beforeEach(() => {
  sendSmtpMail.mockReset();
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

function decodedBody(message: string): string {
  const parts = message.split("\r\n\r\n").slice(1);
  return parts.map((part) => Buffer.from(part.split("\r\n--")[0].replace(/\r\n/g, ""), "base64").toString("utf8")).join("\n");
}

describe("sendMagicLinkEmail", () => {
  it("sends the link over SMTP from the configured sender", async () => {
    configureSmtp();
    sendSmtpMail.mockResolvedValue();

    await sendMagicLinkEmail("host@example.com", link);

    const sent = sendSmtpMail.mock.calls[0][0];
    expect(sent).toMatchObject({
      host: "smtp.sumopod.test",
      port: 465,
      username: "login@bagistruk.example",
      password: "rahasia",
      from: "login@bagistruk.example",
      to: "host@example.com",
    });
    expect(sent.message).toContain('From: "BagiStruk" <login@bagistruk.example>');
    expect(sent.message).toContain("Subject: Link masuk BagiStruk");
    const body = decodedBody(sent.message);
    expect(body).toContain(link);
    expect(body).toContain(link.replaceAll("&", "&amp;"));
  });

  it("names the SMTP login keys when the server rejects the credentials", async () => {
    configureSmtp();
    sendSmtpMail.mockRejectedValue(new SmtpError("auth", "Server SMTP membalas 535 auth failed", 535));

    const error = await rejection(sendMagicLinkEmail("host@example.com", link));
    expect(error.statusCode).toBe(502);
    expect(error.message).toContain("SMTP_USERNAME dan SMTP_PASSWORD");
    expect(error.message).toContain("535");
  });

  it("points at the sender domain when MAIL FROM is refused", async () => {
    configureSmtp();
    sendSmtpMail.mockRejectedValue(new SmtpError("sender", "553 sender not owned", 553));

    const error = await rejection(sendMagicLinkEmail("host@example.com", link));
    expect(error.message).toContain("EMAIL_FROM");
  });

  it("treats a refused recipient as the visitor's typo, not a server fault", async () => {
    configureSmtp();
    sendSmtpMail.mockRejectedValue(new SmtpError("recipient", "550 no such user", 550));

    const error = await rejection(sendMagicLinkEmail("host@example.com", link));
    expect(error.statusCode).toBe(400);
  });

  it("offers Google when the mail server cannot be reached", async () => {
    configureSmtp();
    sendSmtpMail.mockRejectedValue(new SmtpError("timeout", "tidak merespons"));

    const error = await rejection(sendMagicLinkEmail("host@example.com", link));
    expect(error.statusCode).toBe(502);
    expect(error.message).toContain("Google");
  });

  it("answers 503 naming every SMTP key when email is not configured outside development", async () => {
    vi.stubEnv("NODE_ENV", "production");
    clearSmtp();

    const error = await rejection(sendMagicLinkEmail("host@example.com", link));
    expect(error.statusCode).toBe(503);
    expect(error.message).toContain("SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD, EMAIL_FROM");
    expect(sendSmtpMail).not.toHaveBeenCalled();
  });

  it("prints the link to the terminal in next dev when email is not configured", async () => {
    vi.stubEnv("NODE_ENV", "development");
    clearSmtp();
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    await sendMagicLinkEmail("host@example.com", link);
    expect(String(info.mock.calls[0][0])).toContain(link);
    expect(sendSmtpMail).not.toHaveBeenCalled();
  });
});
