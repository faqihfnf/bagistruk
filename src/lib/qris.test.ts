import { describe, expect, it } from "vitest";
import { sampleStaticQris } from "@/test/qris-fixture";
import {
  crc16Ccitt,
  formatCrc,
  inspectQris,
  isValidQrisPayload,
  parseTlv,
  serializeTlv,
  toDynamicQris,
} from "./qris";

describe("CRC-16/CCITT-FALSE", () => {
  it("matches the standard check value", () => {
    expect(crc16Ccitt("123456789")).toBe(0x29b1);
    expect(formatCrc("123456789")).toBe("29B1");
  });
});

describe("TLV", () => {
  it("round-trips nested EMVCo fields", () => {
    const payload = sampleStaticQris();
    expect(serializeTlv(parseTlv(payload))).toBe(payload);
  });

  it("rejects truncated data", () => {
    expect(() => parseTlv("00020101051")).toThrow("Panjang data QRIS tidak sesuai.");
    expect(() => parseTlv("hello")).toThrow("Struktur kode QR tidak dikenali.");
  });
});

describe("inspectQris", () => {
  it("reads merchant details from a valid static QRIS", () => {
    expect(inspectQris(sampleStaticQris())).toEqual({
      merchantName: "WARUNG CONTOH",
      merchantCity: "JAKARTA",
      isStatic: true,
      amount: null,
    });
  });

  it("rejects a payload whose checksum was tampered with", () => {
    const tampered = sampleStaticQris().replace("WARUNG CONTOH", "WARUNG PALSU!");
    expect(() => inspectQris(tampered)).toThrow("Checksum QRIS tidak cocok");
    expect(isValidQrisPayload(tampered)).toBe(false);
  });

  it("rejects QR codes that are not Indonesian QRIS", () => {
    expect(isValidQrisPayload("https://example.com")).toBe(false);
    const body = serializeTlv([
      { tag: "00", value: "01" },
      { tag: "53", value: "840" },
      { tag: "58", value: "US" },
    ]);
    expect(() => inspectQris(`${body}6304${formatCrc(`${body}6304`)}`)).toThrow("bukan QRIS Rupiah");
  });
});

describe("toDynamicQris", () => {
  it("adds the amount, marks the QR dynamic and keeps a valid checksum", () => {
    const dynamic = toDynamicQris(sampleStaticQris(), 42_000);
    expect(inspectQris(dynamic)).toEqual({
      merchantName: "WARUNG CONTOH",
      merchantCity: "JAKARTA",
      isStatic: false,
      amount: 42_000,
    });
  });

  it("places tag 54 between 53 and 58, as EMVCo orders tags ascending", () => {
    const tags = parseTlv(toDynamicQris(sampleStaticQris(), 16_979)).map((field) => field.tag);
    expect(tags).toEqual(["00", "01", "26", "51", "52", "53", "54", "58", "59", "60", "63"]);
    expect(toDynamicQris(sampleStaticQris(), 16_979)).toContain("540516979");
  });

  it("replaces an amount that is already present instead of adding a second one", () => {
    const once = toDynamicQris(sampleStaticQris(), 10_000);
    const twice = toDynamicQris(once, 7_500);
    expect(parseTlv(twice).filter((field) => field.tag === "54")).toEqual([{ tag: "54", value: "7500" }]);
    expect(isValidQrisPayload(twice)).toBe(true);
  });

  it("refuses amounts a payer could not be charged", () => {
    expect(() => toDynamicQris(sampleStaticQris(), 0)).toThrow("lebih dari 0");
    expect(() => toDynamicQris(sampleStaticQris(), 1_500.5)).toThrow("bilangan bulat");
    expect(() => toDynamicQris(sampleStaticQris(), -5)).toThrow("lebih dari 0");
  });

  it("refuses a payload whose checksum is broken", () => {
    const broken = sampleStaticQris().replace("WARUNG", "WARUNK");
    expect(() => toDynamicQris(broken, 5_000)).toThrow("Checksum QRIS tidak cocok");
  });
});
