import jsQR from "jsqr";
import { QrisFormatError, inspectQris, type QrisInfo } from "@/lib/qris";

export type QrisDecodeResult =
  | { ok: true; payload: string; info: QrisInfo }
  | { ok: false; reason: string };

// QR finder patterns are found more reliably on a moderately sized image than a 12 MP photo.
const DECODE_SIDES = [1000, 1600, 600];

async function readPixels(file: Blob, maxSide: number): Promise<ImageData> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Canvas 2D tidak tersedia.");
    context.drawImage(bitmap, 0, 0, width, height);
    return context.getImageData(0, 0, width, height);
  } finally {
    bitmap.close();
  }
}

/** Reads the static QRIS payload from the host's screenshot or photo, entirely in the browser. */
export async function decodeQrisImage(file: Blob): Promise<QrisDecodeResult> {
  let payload: string | null = null;
  for (const side of DECODE_SIDES) {
    const pixels = await readPixels(file, side);
    const code = jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: "attemptBoth" });
    if (code?.data) {
      payload = code.data;
      break;
    }
  }

  if (!payload) {
    return { ok: false, reason: "Kode QR tidak terbaca otomatis dari gambar ini." };
  }
  try {
    return { ok: true, payload: payload.trim(), info: inspectQris(payload) };
  } catch (error) {
    if (error instanceof QrisFormatError) return { ok: false, reason: error.message };
    throw error;
  }
}
