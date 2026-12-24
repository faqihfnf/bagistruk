import { describe, expect, it } from "vitest";
import { sampleStaticQris } from "@/test/qris-fixture";
import { emptyDraft } from "./bill-draft";
import {
  describeQris,
  isMethodApplied,
  isPaymentEmpty,
  membersToAdd,
  parseMemberList,
  paymentPatchFor,
  type SavedPaymentMethod,
} from "./saved-presets";

const bank: SavedPaymentMethod = {
  id: "m1",
  type: "BANK",
  label: "BCA",
  accountNumber: "5410982311",
  accountName: "Budi Santoso",
  qrisPayload: null,
  isDefault: true,
  createdAt: "2026-12-01T00:00:00Z",
};
const qris: SavedPaymentMethod = { ...bank, id: "m2", type: "QRIS", label: "Warung", accountNumber: null, accountName: null, qrisPayload: "000201" };

describe("payment presets", () => {
  it("fills the account half or the QRIS half of the form", () => {
    expect(paymentPatchFor(bank)).toEqual({ methodLabel: "BCA", accountNumber: "5410982311", accountName: "Budi Santoso" });
    expect(paymentPatchFor(qris)).toEqual({ qrisPayload: "000201", qrisImageKey: null });
  });

  it("knows when the form is still blank and which preset is in it", () => {
    const payment = emptyDraft().payment;
    expect(isPaymentEmpty(payment)).toBe(true);
    const filled = { ...payment, ...paymentPatchFor(bank) };
    expect(isPaymentEmpty(filled)).toBe(false);
    expect(isMethodApplied(bank, filled)).toBe(true);
    expect(isMethodApplied(qris, filled)).toBe(false);
    expect(isPaymentEmpty({ ...payment, qrisImageKey: "qris/x.webp" })).toBe(false);
  });
});

describe("group members", () => {
  it("splits on commas and new lines, dropping blanks and repeated names", () => {
    expect(parseMemberList(" Rina, dimas ,\nAyu,, RINA ,  Budi   Santoso ")).toEqual(["Rina", "dimas", "Ayu", "Budi Santoso"]);
  });

  it("adds only people missing from the bill, within the room left", () => {
    expect(membersToAdd(["Rina", "Host"], ["rina", "Dimas", "Ayu", "dimas"], 10)).toEqual(["Dimas", "Ayu"]);
    expect(membersToAdd([], ["A", "B", "C"], 2)).toEqual(["A", "B"]);
    expect(membersToAdd([], ["A"], -1)).toEqual([]);
  });
});

describe("describeQris", () => {
  it("names the merchant and city, or gives up quietly on bad payloads", () => {
    expect(describeQris(sampleStaticQris())).toBe("WARUNG CONTOH, JAKARTA");
    expect(describeQris("bukan qris")).toBeNull();
    expect(describeQris(null)).toBeNull();
  });
});
