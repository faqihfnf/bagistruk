import { describe, expect, it } from "vitest";
import { sampleStaticQris } from "@/test/qris-fixture";
import { crc16Ccitt, formatCrc, inspectQris, isValidQrisPayload, parseTlv, serializeTlv } from "./qris";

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
