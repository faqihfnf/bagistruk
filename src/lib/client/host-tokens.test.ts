import { describe, expect, it } from "vitest";
import { managePath, tokenFromManageLink } from "./host-tokens";

describe("tokenFromManageLink", () => {
  it("round-trips the token that managePath puts in the fragment", () => {
    const token = "Ab_-9xYz0123456789abcdefghijklmnopqrstuvwx";
    expect(tokenFromManageLink(`https://bagistruk.example${managePath("makan-k7m2", token)}`)).toBe(token);
    expect(tokenFromManageLink(`#t=${token}`)).toBe(token);
  });

  it("returns null when the link carries no token", () => {
    expect(tokenFromManageLink("https://bagistruk.example/b/makan-k7m2")).toBeNull();
    expect(tokenFromManageLink("https://bagistruk.example/b/makan-k7m2/manage#t=")).toBeNull();
    expect(tokenFromManageLink("bukan link")).toBeNull();
  });
});
