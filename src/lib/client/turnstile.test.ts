import { describe, expect, it } from "vitest";
import { turnstileProblemMessage } from "./turnstile";

describe("turnstileProblemMessage", () => {
  it("shows the Cloudflare error code so a failing widget can be looked up", () => {
    expect(turnstileProblemMessage({ kind: "widget", code: "600010" }, false)).toContain("kode 600010");
  });

  it("points to Google only when Google sign-in is on", () => {
    expect(turnstileProblemMessage({ kind: "script" }, true)).toContain("masuk dengan Google");
    expect(turnstileProblemMessage({ kind: "script" }, false)).not.toContain("Google");
  });

  it("tells a visitor stuck on the challenge what to do", () => {
    expect(turnstileProblemMessage({ kind: "timeout" }, false)).toContain("Coba lagi");
    expect(turnstileProblemMessage({ kind: "unsupported" }, false)).toContain("Perbarui browser");
  });
});
