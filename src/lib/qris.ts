/**
 * QRIS follows EMVCo Merchant-Presented Mode: a flat list of TLV fields
 * (2-digit tag, 2-digit length, value), ending with tag 63 = CRC-16/CCITT-FALSE
 * over everything before the CRC value (including "6304").
 */

export interface TlvField {
  tag: string;
  value: string;
}

export class QrisFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QrisFormatError";
  }
}

export function crc16Ccitt(input: string): number {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

export function formatCrc(input: string): string {
  return crc16Ccitt(input).toString(16).toUpperCase().padStart(4, "0");
}

export function parseTlv(payload: string): TlvField[] {
  const fields: TlvField[] = [];
  let index = 0;
  while (index < payload.length) {
    const tag = payload.slice(index, index + 2);
    const lengthText = payload.slice(index + 2, index + 4);
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(lengthText)) {
      throw new QrisFormatError("Struktur kode QR tidak dikenali.");
    }
    const length = Number(lengthText);
    const value = payload.slice(index + 4, index + 4 + length);
    if (value.length !== length) throw new QrisFormatError("Panjang data QRIS tidak sesuai.");
    fields.push({ tag, value });
    index += 4 + length;
  }
  return fields;
}

export function serializeTlv(fields: TlvField[]): string {
  return fields
    .map(({ tag, value }) => {
      if (value.length > 99) throw new QrisFormatError(`Nilai tag ${tag} terlalu panjang.`);
      return `${tag}${String(value.length).padStart(2, "0")}${value}`;
    })
    .join("");
}

export interface QrisInfo {
  merchantName: string | null;
  merchantCity: string | null;
  isStatic: boolean;
  amount: number | null;
}

/** Validates structure and checksum; throws QrisFormatError with a user-facing reason. */
export function inspectQris(payload: string): QrisInfo {
  const trimmed = payload.trim();
  const fields = parseTlv(trimmed);
  const get = (tag: string) => fields.find((field) => field.tag === tag)?.value ?? null;

  if (fields[0]?.tag !== "00" || fields[0].value !== "01") {
    throw new QrisFormatError("Ini bukan kode QRIS.");
  }
  const crcField = fields[fields.length - 1];
  if (crcField?.tag !== "63" || crcField.value.length !== 4) {
    throw new QrisFormatError("Kode QRIS tidak punya checksum.");
  }
  if (formatCrc(trimmed.slice(0, -4)) !== crcField.value.toUpperCase()) {
    throw new QrisFormatError("Checksum QRIS tidak cocok. Foto ulang kode QR-nya.");
  }
  if (get("58") !== "ID" || get("53") !== "360") {
    throw new QrisFormatError("Kode QR ini bukan QRIS Rupiah Indonesia.");
  }

  const amount = get("54");
  return {
    merchantName: get("59"),
    merchantCity: get("60"),
    isStatic: get("01") !== "12",
    amount: amount ? Math.round(Number(amount)) : null,
  };
}

export function isValidQrisPayload(payload: string): boolean {
  try {
    inspectQris(payload);
    return true;
  } catch (error) {
    if (error instanceof QrisFormatError) return false;
    throw error;
  }
}
