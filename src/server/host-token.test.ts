import { describe, expect, it } from "vitest";
import { generateHostToken, hashHostToken, verifyHostToken } from "./host-token";

describe("host token", () => {
  it("generates 256-bit URL-safe tokens", () => {
    const token = generateHostToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateHostToken()).not.toBe(token);
  });

  it("hashes deterministically to SHA-256 hex", async () => {
    expect(await hashHostToken("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
  });

  it("verifies only the original token", async () => {
    const token = generateHostToken();
    const hash = await hashHostToken(token);
    expect(await verifyHostToken(token, hash)).toBe(true);
    expect(await verifyHostToken(`${token}x`, hash)).toBe(false);
    expect(await verifyHostToken(token, "short")).toBe(false);
  });
});
