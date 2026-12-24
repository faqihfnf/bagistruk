import { describe, expect, it } from "vitest";
import { firstParam, loginPath, safeNextPath } from "./auth-redirect";

describe("safeNextPath", () => {
  it("keeps same-site paths with their query", () => {
    expect(safeNextPath("/dashboard/new")).toBe("/dashboard/new");
    expect(safeNextPath("/dashboard?filter=PAID")).toBe("/dashboard?filter=PAID");
  });

  it("falls back for anything that could leave the site", () => {
    for (const value of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "dashboard",
      "/\tevil",
      "",
      null,
      undefined,
    ]) {
      expect(safeNextPath(value)).toBe("/dashboard");
    }
  });
});

describe("loginPath", () => {
  it("omits next for the default destination and encodes the rest", () => {
    expect(loginPath("/dashboard")).toBe("/login");
    expect(loginPath("/dashboard/new")).toBe("/login?next=%2Fdashboard%2Fnew");
    expect(loginPath("https://evil.example")).toBe("/login");
  });
});

describe("firstParam", () => {
  it("reads single and repeated search params", () => {
    expect(firstParam("a")).toBe("a");
    expect(firstParam(["a", "b"])).toBe("a");
    expect(firstParam(undefined)).toBeUndefined();
  });
});
