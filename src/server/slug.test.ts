import { describe, expect, it } from "vitest";
import { BILL_SLUG_PATTERN, createBillSlug, randomSuffix, slugifyTitle } from "./slug";

describe("bill slug", () => {
  it("turns an Indonesian title into a short readable prefix", () => {
    expect(slugifyTitle("Makan Siang Tim Operasional!")).toBe("makan-siang-tim-oper");
    expect(slugifyTitle("Kopi Café Pagi")).toBe("kopi-cafe-pagi");
    expect(slugifyTitle("🍜🍜")).toBe("");
  });

  it("adds a random suffix and always fits the 32-char column", () => {
    const slug = createBillSlug("Makan Siang Tim Operasional Kuningan");
    expect(slug).toMatch(/^makan-siang-tim-oper-[2-9a-z]{8}$/);
    expect(slug.length).toBeLessThanOrEqual(32);
    expect(BILL_SLUG_PATTERN.test(slug)).toBe(true);
    expect(createBillSlug("")).toMatch(/^[2-9a-z]{10}$/);
  });

  it("never uses look-alike characters", () => {
    expect(randomSuffix(400)).not.toMatch(/[01ilo]/);
  });
});
