import { describe, expect, it } from "vitest";
import { authErrorMessage, loginErrorMessage } from "./login-errors";

describe("loginErrorMessage", () => {
  it("explains the codes Better Auth sends back after a failed login", () => {
    expect(loginErrorMessage("INVALID_TOKEN")).toContain("Minta link baru");
    expect(loginErrorMessage("access_denied")).toContain("dibatalkan");
  });

  it("shows unknown codes only when they look like codes", () => {
    expect(loginErrorMessage("some_new_code")).toBe("Login gagal (kode: some_new_code). Coba lagi.");
    expect(loginErrorMessage("<script>")).toBe("Login gagal (kode: tidak dikenal). Coba lagi.");
    expect(loginErrorMessage(undefined)).toBeNull();
  });
});

describe("authErrorMessage", () => {
  it("never shows Better Auth's English rate-limit text", () => {
    expect(authErrorMessage({ status: 429, message: "Too many requests. Please try again later." })).toBe(
      "Terlalu banyak percobaan. Tunggu sekitar satu menit lalu coba lagi."
    );
    expect(authErrorMessage({ status: 400, code: "INVALID_EMAIL", message: "Invalid email" })).toContain("tidak valid");
  });

  it("translates the Turnstile check's English errors", () => {
    expect(
      authErrorMessage({ status: 403, code: "VERIFICATION_FAILED", message: "Captcha verification failed" })
    ).toContain("Verifikasi keamanan ditolak");
    expect(authErrorMessage({ status: 400, code: "MISSING_RESPONSE", message: "Missing CAPTCHA response" })).toContain(
      "belum selesai"
    );
    expect(authErrorMessage({ status: 500, code: "UNKNOWN_ERROR", message: "Something went wrong" })).toContain(
      "belum bisa memeriksa"
    );
  });

  it("keeps this app's own messages and falls back to the status", () => {
    expect(authErrorMessage({ status: 502, message: "Email masuk gagal dikirim." })).toBe("Email masuk gagal dikirim.");
    expect(authErrorMessage({ status: 500 })).toBe("Login gagal (status 500). Coba lagi.");
    expect(authErrorMessage(null)).toBe("Login gagal. Coba lagi.");
  });
});
