import { describe, expect, it } from "vitest";
import { initials, shortName } from "./initials";

describe("initials", () => {
  it("takes the first letter of the first two words", () => {
    expect(initials("Budi Santoso Wijaya")).toBe("BS");
    expect(initials("  ayu  ")).toBe("A");
  });

  it("falls back to the email, then to a placeholder", () => {
    expect(initials("", "rina@example.com")).toBe("R");
    expect(initials("   ")).toBe("?");
  });
});

describe("shortName", () => {
  it("prefers the first name, then the email's local part", () => {
    expect(shortName("Budi Santoso")).toBe("Budi");
    expect(shortName("", "rina.k@example.com")).toBe("rina.k");
    expect(shortName("")).toBe("Akun");
  });
});
