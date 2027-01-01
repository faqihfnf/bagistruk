import { describe, expect, it } from "vitest";
import { buildMessage, encodeHeaderText, formatMailbox, parseMailbox } from "./mime";

function decodePart(message: string, type: string): string {
  const start = message.indexOf(`Content-Type: ${type}; charset=UTF-8`);
  const body = message.slice(message.indexOf("\r\n\r\n", start) + 4, message.indexOf("\r\n--", start));
  return Buffer.from(body.replace(/\r\n/g, ""), "base64").toString("utf8");
}

describe("parseMailbox", () => {
  it("reads a named sender and a bare address", () => {
    expect(parseMailbox("BagiStruk <login@bagistruk.my.id>")).toEqual({
      name: "BagiStruk",
      address: "login@bagistruk.my.id",
    });
    expect(parseMailbox('"Bagi Struk" <login@bagistruk.my.id>')).toEqual({
      name: "Bagi Struk",
      address: "login@bagistruk.my.id",
    });
    expect(parseMailbox(" login@bagistruk.my.id ")).toEqual({ address: "login@bagistruk.my.id" });
  });

  it("rejects values that are not exactly one address", () => {
    expect(parseMailbox("BagiStruk")).toBeNull();
    expect(parseMailbox("a@b.com, c@d.com")).toBeNull();
    expect(parseMailbox("login@bagistruk.my.id\r\nBcc: x@y.com")).toBeNull();
  });
});

describe("header encoding", () => {
  it("keeps ASCII as is and encodes anything else", () => {
    expect(encodeHeaderText("Link masuk BagiStruk")).toBe("Link masuk BagiStruk");
    expect(encodeHeaderText("Tagihan ☕")).toBe(`=?UTF-8?B?${Buffer.from("Tagihan ☕").toString("base64")}?=`);
  });

  it("refuses line breaks that would inject headers", () => {
    expect(() => encodeHeaderText("Halo\r\nBcc: x@y.com")).toThrow();
  });

  it("quotes display names", () => {
    expect(formatMailbox({ name: 'Bagi "Struk"', address: "a@b.id" })).toBe('"Bagi \\"Struk\\"" <a@b.id>');
    expect(formatMailbox({ address: "a@b.id" })).toBe("<a@b.id>");
  });
});

describe("buildMessage", () => {
  const link = "https://bagistruk.my.id/api/auth/magic-link/verify?token=abc&callbackURL=%2Fdashboard";
  const message = buildMessage(
    {
      from: { name: "BagiStruk", address: "login@bagistruk.my.id" },
      to: "host@example.com",
      subject: "Link masuk BagiStruk",
      text: `Klik link ini:\n${link}`,
      html: `<p><a href="${link}">Masuk</a></p>`,
    },
    { date: new Date("2027-01-01T10:00:00Z"), id: "fixed-id" }
  );

  it("writes the headers a mail server and inbox expect", () => {
    const head = message.slice(0, message.indexOf("\r\n\r\n"));
    expect(head).toContain('From: "BagiStruk" <login@bagistruk.my.id>');
    expect(head).toContain("To: <host@example.com>");
    expect(head).toContain("Subject: Link masuk BagiStruk");
    expect(head).toContain("Date: Fri, 01 Jan 2027 10:00:00 GMT");
    expect(head).toContain("Message-ID: <fixed-id@bagistruk.my.id>");
    expect(head).toContain('Content-Type: multipart/alternative; boundary="bagistruk-fixed-id"');
  });

  it("carries the link unchanged in both parts", () => {
    expect(decodePart(message, "text/plain")).toContain(link);
    expect(decodePart(message, "text/html")).toContain(link);
  });

  it("uses CRLF line endings and lines of at most 78 characters", () => {
    expect(message.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    for (const line of message.split("\r\n")) expect(line.length).toBeLessThanOrEqual(78);
  });

  it("rejects a recipient that is not an address", () => {
    expect(() =>
      buildMessage({ from: { address: "a@b.id" }, to: "x@y.com\r\nBcc: z@w.com", subject: "s", text: "t", html: "h" })
    ).toThrow();
  });
});
