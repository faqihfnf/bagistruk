import { describe, expect, it } from "vitest";
import { toDynamicQris } from "@/lib/qris";
import { sampleStaticQris } from "@/test/qris-fixture";
import { createGroupSchema, createPaymentMethodSchema, updateGroupSchema, updateSettingsSchema } from "./schemas";

describe("saved payment method input", () => {
  it("needs bank, number and name for accounts", () => {
    expect(
      createPaymentMethodSchema.parse({ type: "BANK", label: " BCA ", accountNumber: "5410982311", accountName: "Budi" })
    ).toEqual({ type: "BANK", label: "BCA", accountNumber: "5410982311", accountName: "Budi", isDefault: false });

    const missing = createPaymentMethodSchema.safeParse({ type: "EWALLET", label: "GoPay", accountNumber: " ", accountName: "Budi" });
    expect(missing.error?.issues[0].message).toBe("Nomor rekening wajib diisi.");
  });

  it("keeps only static QRIS payloads with a valid checksum", () => {
    const payload = sampleStaticQris();
    expect(createPaymentMethodSchema.parse({ type: "QRIS", label: "Warung", qrisPayload: payload, isDefault: true })).toMatchObject({
      qrisPayload: payload,
      isDefault: true,
    });

    const dynamic = createPaymentMethodSchema.safeParse({ type: "QRIS", label: "Warung", qrisPayload: toDynamicQris(payload, 15_000) });
    expect(dynamic.error?.issues[0].message).toContain("QRIS dinamis");

    const broken = createPaymentMethodSchema.safeParse({ type: "QRIS", label: "Warung", qrisPayload: `${payload.slice(0, -4)}0000` });
    expect(broken.error?.issues[0].message).toContain("Checksum QRIS tidak cocok");
  });

  it("rejects unknown types", () => {
    expect(createPaymentMethodSchema.safeParse({ type: "CASH", label: "x" }).success).toBe(false);
  });
});

describe("group input", () => {
  it("cleans member names and drops repeats", () => {
    expect(createGroupSchema.parse({ name: " Anak Kos ", members: [" Rina", "rina", "", "Dimas  Putra"] })).toEqual({
      name: "Anak Kos",
      members: ["Rina", "Dimas Putra"],
    });
  });

  it("caps a group at 50 people and requires some change on update", () => {
    const many = Array.from({ length: 51 }, (_, i) => `Teman ${i}`);
    expect(createGroupSchema.safeParse({ name: "Kantor", members: many }).error?.issues[0].message).toBe(
      "Maksimal 50 anggota per grup."
    );
    expect(updateGroupSchema.safeParse({}).success).toBe(false);
    expect(updateGroupSchema.parse({ members: ["A"] })).toEqual({ members: ["A"] });
  });
});

describe("settings input", () => {
  it("accepts only known reminder tones", () => {
    expect(updateSettingsSchema.parse({ reminderTone: "bercanda" })).toEqual({ reminderTone: "bercanda" });
    expect(updateSettingsSchema.safeParse({ reminderTone: "galak" }).success).toBe(false);
  });
});
