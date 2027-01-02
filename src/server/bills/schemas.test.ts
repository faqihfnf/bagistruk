import { describe, expect, it } from "vitest";
import { sampleStaticQris } from "@/test/qris-fixture";
import { validBillPayload } from "./fixtures";
import { claimPaymentSchema, createBillSchema } from "./schemas";

const issues = (payload: unknown) => {
  const result = createBillSchema.safeParse(payload);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe("createBillSchema", () => {
  it("accepts a complete bill and fills defaults", () => {
    const parsed = createBillSchema.parse(validBillPayload());
    expect(parsed.assignments[0].shareWeight).toBe(1);
    expect(parsed.payment.qrisPayload).toBeNull();
  });

  it("refuses to publish while a menu item has no owner", () => {
    const payload = validBillPayload();
    payload.assignments = [{ itemClientId: "i1", participantClientId: "p1" }];
    expect(issues(payload)).toContainEqual(expect.stringContaining("1 menu belum dipilih siapa pun: Tahu Mendoan"));
  });

  it("requires either a full account or a QRIS", () => {
    const payload = validBillPayload();
    payload.payment = { methodLabel: "BCA", accountNumber: "", accountName: "" };
    expect(issues(payload)).toContainEqual(expect.stringContaining("unggah QRIS"));

    payload.payment = { qrisPayload: sampleStaticQris() };
    expect(issues(payload)).toEqual([]);

    payload.payment = { qrisPayload: sampleStaticQris().slice(0, -1) + "0" };
    expect(issues(payload)).toContainEqual("Kode QRIS tidak valid atau checksum-nya rusak.");
  });

  it("rejects fractional rupiah, dangling references, and foreign upload keys", () => {
    const fractional = validBillPayload();
    (fractional.items as Array<Record<string, unknown>>)[0].lineTotal = 20_000.5;
    expect(issues(fractional)).toContainEqual("Nominal harus Rupiah bulat.");

    const dangling = validBillPayload();
    (dangling.assignments as unknown[]).push({ itemClientId: "i1", participantClientId: "ghost" });
    expect(issues(dangling)).toContainEqual("Pembagian merujuk menu atau peserta yang tidak ada.");

    const foreignKey = validBillPayload();
    foreignKey.receiptImageKey = "proofs/2026/12/3f2b8c1e-7d4a-4c9b-8e2f-1a2b3c4d5e6f.webp";
    expect(issues(foreignKey)).toContainEqual("Kunci file tidak dikenal.");
  });
});

describe("createBillSchema host flag", () => {
  const withHosts = (...hostIndexes: number[]) => {
    const payload = validBillPayload();
    return {
      ...payload,
      participants: (payload.participants as Array<Record<string, unknown>>).map((p, index) => ({ ...p, isHost: hostIndexes.includes(index) })),
    };
  };

  it("defaults to no host and accepts exactly one", () => {
    expect(createBillSchema.parse(validBillPayload()).participants.every((p) => !p.isHost)).toBe(true);
    expect(issues(withHosts(0))).toEqual([]);
  });

  it("refuses two hosts, or a bill with only the host", () => {
    expect(issues(withHosts(0, 1))).toContain("Hanya satu peserta yang bisa ditandai sebagai yang bayar.");
    expect(issues(withHosts(0, 1, 2))).toContain("Tambahkan minimal satu teman selain yang bayar.");
  });
});

describe("claimPaymentSchema", () => {
  it("only accepts proof keys minted for proofs", () => {
    expect(claimPaymentSchema.parse({}).proofImageKey).toBeNull();
    expect(
      claimPaymentSchema.safeParse({ proofImageKey: "receipts/2026/12/3f2b8c1e-7d4a-4c9b-8e2f-1a2b3c4d5e6f.webp" })
        .success
    ).toBe(false);
  });
});
