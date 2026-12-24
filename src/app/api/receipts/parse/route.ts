import { z } from "zod";
import { SumopodError, parseReceiptWithSumopod } from "@/lib/sumopod-parser";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads";
import { refundScan, reserveScan } from "@/server/account/service";
import { requireSessionUser } from "@/server/auth/session";
import { getSumopodConfig } from "@/server/env";
import { HttpError, jsonError, readJsonBody, toErrorResponse } from "@/server/http";
import { RATE_LIMITS, enforceRateLimit } from "@/server/rate-limit";

const PARSE_TIMEOUT_MS = 45_000;
const MAX_DATA_URL_LENGTH = Math.ceil((MAX_UPLOAD_BYTES * 4) / 3) + 64;

const parseRequestSchema = z.object({
  imageDataUrl: z
    .string()
    .max(MAX_DATA_URL_LENGTH, "Gambar terlalu besar. Maksimal 10 MB setelah dikompres.")
    .regex(
      /^data:image\/(webp|jpeg|png);base64,/,
      "Gambar harus dikirim sebagai data URL WebP, JPEG, atau PNG."
    ),
});

const UNREADABLE_MESSAGE =
  "Struk belum bisa dibaca otomatis. Coba foto yang lebih terang dan tegak, atau isi manual.";

function sumopodErrorResponse(error: SumopodError): Response {
  console.error("[POST /api/receipts/parse]", error);

  switch (error.kind) {
    case "timeout":
      return jsonError(504, {
        code: "AI_UNAVAILABLE",
        message: "Pemindaian struk melebihi 45 detik. Coba lagi, atau isi manual.",
      });
    case "network":
      return jsonError(502, {
        code: "AI_UNAVAILABLE",
        message: "Server tidak bisa menghubungi layanan pemindai struk. Coba lagi, atau isi manual.",
      });
    case "http": {
      const status = error.status ?? 0;
      const message =
        status === 401 || status === 403
          ? `Kunci API Sumopod ditolak (status ${status}). Periksa SUMOPOD_API_KEY.`
          : status === 429
            ? "Kuota pemindai struk sedang penuh. Tunggu sebentar lalu coba lagi, atau isi manual."
            : `Layanan pemindai struk sedang bermasalah (status ${status}). Coba lagi, atau isi manual.`;
      return jsonError(502, { code: "AI_UNAVAILABLE", message });
    }
    case "empty":
    case "invalid_json":
    case "schema":
      return jsonError(422, { code: "AI_UNREADABLE", message: UNREADABLE_MESSAGE });
  }
}

export async function POST(request: Request) {
  try {
    const config = getSumopodConfig();
    const host = await requireSessionUser(request);
    // Counted per account before the body is read, so a flood of large payloads is cut off cheaply.
    await enforceRateLimit(request, RATE_LIMITS.receiptParse, `user:${host.id}`);
    const { imageDataUrl } = await readJsonBody(request, parseRequestSchema);

    // The monthly quota is taken before the paid call and given back if no receipt comes out.
    const scanId = await reserveScan(host.id);
    try {
      const receipt = await parseReceiptWithSumopod({
        ...config,
        imageDataUrl,
        signal: AbortSignal.timeout(PARSE_TIMEOUT_MS),
      });
      if (receipt.items.length === 0) {
        throw new HttpError(
          422,
          "AI_UNREADABLE",
          "Tidak ada menu yang terbaca dari gambar ini. Coba foto yang lebih tajam, atau isi manual."
        );
      }
      return Response.json({ receipt }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      await refundScan(scanId);
      throw error;
    }
  } catch (error) {
    if (error instanceof SumopodError) return sumopodErrorResponse(error);
    return toErrorResponse(error, "POST /api/receipts/parse");
  }
}
