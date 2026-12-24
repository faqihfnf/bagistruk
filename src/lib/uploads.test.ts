import { describe, expect, it } from "vitest";
import { buildObjectKey, isObjectKeyFor } from "./uploads";

const id = "3f2b8c1e-7d4a-4c9b-8e2f-1a2b3c4d5e6f";

describe("object keys", () => {
  it("groups uploads by purpose and UTC month", () => {
    const key = buildObjectKey("proof", "image/webp", id, new Date("2026-01-31T23:30:00Z"));
    expect(key).toBe(`proofs/2026/01/${id}.webp`);
  });

  it("accepts only keys of the expected purpose", () => {
    const receiptKey = buildObjectKey("receipt", "image/jpeg", id, new Date("2026-12-24T00:00:00Z"));
    expect(isObjectKeyFor("receipt", receiptKey)).toBe(true);
    expect(isObjectKeyFor("proof", receiptKey)).toBe(false);
    expect(isObjectKeyFor("receipt", "receipts/2026/12/../../secret.webp")).toBe(false);
    expect(isObjectKeyFor("qris", `qris/2026/12/${id}.gif`)).toBe(false);
  });
});
