import { describe, expect, it } from "vitest";
import { MAGIC_LINK_TTL_MINUTES, magicLinkEmail } from "./magic-link-email";

const link = "https://bagistruk.example/api/auth/magic-link/verify?token=abc&callbackURL=%2Fdashboard";

describe("magicLinkEmail", () => {
  it("puts the link in both parts, escaped in the HTML", () => {
    const email = magicLinkEmail(link);
    expect(email.subject).toBe("Link masuk BagiStruk");
    expect(email.text).toContain(link);
    expect(email.html).toContain(`href="${link.replaceAll("&", "&amp;")}"`);
    expect(email.html).not.toContain("token=abc&callbackURL");
  });

  it("states how long the link lasts and what to do if it was not requested", () => {
    const { text, html } = magicLinkEmail(link);
    for (const part of [text, html]) {
      expect(part).toContain(`Link berlaku ${MAGIC_LINK_TTL_MINUTES} menit`);
      expect(part).toContain("abaikan email ini");
    }
  });

  it("loads the logo and footer link from the link's own origin", () => {
    const { text, html } = magicLinkEmail(link);
    expect(html).toContain('src="https://bagistruk.example/apple-icon"');
    expect(html).toContain('href="https://bagistruk.example"');
    expect(text).toContain("bagistruk.example");
  });

  it("escapes markup that reaches the HTML through the link", () => {
    const { html } = magicLinkEmail('https://bagistruk.example/verify?next="><script>alert(1)</script>');
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});
