import type { ParsedReceipt } from "@/lib/sumopod-parser";
import type { UploadPurpose } from "@/lib/uploads";
import { ApiClientError, apiRequest, isAbortError } from "./api";

export function createBill(payload: unknown): Promise<{ slug: string; hostToken: string }> {
  return apiRequest("/api/bills", { method: "POST", json: payload });
}

export async function parseReceipt(imageDataUrl: string, signal?: AbortSignal): Promise<ParsedReceipt> {
  const { receipt } = await apiRequest<{ receipt: ParsedReceipt }>("/api/receipts/parse", {
    method: "POST",
    json: { imageDataUrl },
    signal,
  });
  return receipt;
}

/** Presign on the server, then PUT the bytes straight to R2 from the browser. */
export async function uploadImage(blob: Blob, purpose: UploadPurpose, signal?: AbortSignal): Promise<string> {
  const presigned = await apiRequest<{ key: string; uploadUrl: string; headers: Record<string, string> }>(
    "/api/uploads",
    { method: "POST", json: { purpose, contentType: blob.type, contentLength: blob.size }, signal }
  );

  let response: Response;
  try {
    response = await fetch(presigned.uploadUrl, {
      method: "PUT",
      body: blob,
      headers: presigned.headers,
      signal,
    });
  } catch (cause) {
    if (isAbortError(cause)) throw cause;
    console.error("Upload R2 gagal (cek koneksi atau aturan CORS bucket).", cause);
    throw new ApiClientError("Gagal mengunggah gambar. Periksa koneksi lalu coba lagi.", "UPLOAD_FAILED", 0, {
      cause,
    });
  }
  if (!response.ok) {
    throw new ApiClientError(
      `Penyimpanan menolak unggahan (status ${response.status}). Coba lagi.`,
      "UPLOAD_FAILED",
      response.status
    );
  }
  return presigned.key;
}
