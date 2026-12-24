import { describe, expect, it } from "vitest";
import { digitsOnly, formatRupiah, formatThousands, parseRupiahInput } from "./money";

describe("money formatting", () => {
  it("formats whole Rupiah with Indonesian thousand separators", () => {
    expect(formatRupiah(162_500)).toBe("Rp162.500");
    expect(formatRupiah(0)).toBe("Rp0");
    expect(formatRupiah(-5_000)).toBe("-Rp5.000");
    expect(formatRupiah(3333.6)).toBe("Rp3.334");
    expect(formatThousands(1_250_000)).toBe("1.250.000");
  });

  it("parses whatever the user typed into an integer", () => {
    expect(parseRupiahInput("Rp 42.000")).toBe(42_000);
    expect(parseRupiahInput("42,500")).toBe(42_500);
    expect(parseRupiahInput("")).toBe(0);
    expect(parseRupiahInput("abc")).toBe(0);
  });

  it("strips separators from account numbers", () => {
    expect(digitsOnly("541-098 2311")).toBe("5410982311");
    expect(digitsOnly("+62 812-3456-7890")).toBe("6281234567890");
  });
});
