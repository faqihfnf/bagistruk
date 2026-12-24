import { describe, expect, it } from "vitest";
import { loginErrorMessage } from "./login-errors";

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
