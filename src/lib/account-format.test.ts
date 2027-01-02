import { describe, expect, it } from "vitest";
import { accountNumberWarning } from "./account-format";

describe("accountNumberWarning", () => {
  it("accepts account numbers with the usual length, spaces and dashes included", () => {
    expect(accountNumberWarning("BCA", "541 098 2311")).toBeNull();
    expect(accountNumberWarning("Bank Mandiri", "123-00-1234567-8")).toBeNull();
    expect(accountNumberWarning("bri", "123456789012345")).toBeNull();
    expect(accountNumberWarning("CIMB Niaga", "706012345678")).toBeNull();
    expect(accountNumberWarning("BSI", "7123456789")).toBeNull();
  });

  it("warns when a digit is missing or extra", () => {
    expect(accountNumberWarning("BCA", "541098231")).toBe("Nomor rekening BCA biasanya 10 digit, yang terisi 9 digit.");
    expect(accountNumberWarning("BSI", "71234567890")).toBe(
      "Nomor rekening BSI biasanya 10 atau 16 digit, yang terisi 11 digit."
    );
  });

  it("stays quiet for banks whose lengths are not known, and for empty input", () => {
    expect(accountNumberWarning("Bank Jago", "12345")).toBeNull();
    expect(accountNumberWarning("SeaBank", "1")).toBeNull();
    expect(accountNumberWarning("BCA", "   ")).toBeNull();
  });

  it("checks e-wallets as phone numbers", () => {
    expect(accountNumberWarning("GoPay", "0812-3456-7890")).toBeNull();
    expect(accountNumberWarning("DANA", "+62 812 3456 789")).toBeNull();
    expect(accountNumberWarning("OVO", "12345678")).toBe(
      "Nomor OVO biasanya nomor HP yang diawali 08, 10 sampai 13 digit."
    );
  });

  it("flags letters in the number", () => {
    expect(accountNumberWarning("BCA", "54109823l1")).toBe("Nomor hanya boleh berisi angka.");
  });
});
