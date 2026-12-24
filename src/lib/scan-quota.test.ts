import { describe, expect, it } from "vitest";
import { quotaWindow, scansLeft } from "./scan-quota";

describe("quotaWindow", () => {
  it("follows the calendar month in WIB, not UTC", () => {
    // 31 Dec 23:59 WIB is still December...
    expect(quotaWindow(new Date("2026-12-31T16:59:00Z"))).toEqual({
      start: new Date("2026-11-30T17:00:00Z"),
      resetAt: new Date("2026-12-31T17:00:00Z"),
    });
    // ...and one minute later, 1 Jan 00:00 WIB, a new window starts.
    expect(quotaWindow(new Date("2026-12-31T17:00:00Z"))).toEqual({
      start: new Date("2026-12-31T17:00:00Z"),
      resetAt: new Date("2027-01-31T17:00:00Z"),
    });
  });

  it("handles February in a leap year", () => {
    expect(quotaWindow(new Date("2028-02-15T00:00:00Z")).resetAt).toEqual(new Date("2028-02-29T17:00:00Z"));
  });
});

describe("scansLeft", () => {
  it("never goes below zero", () => {
    expect(scansLeft({ used: 7, limit: 20, resetAt: "" })).toBe(13);
    expect(scansLeft({ used: 22, limit: 20, resetAt: "" })).toBe(0);
  });
});
