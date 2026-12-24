import type { PaymentStatus } from "@/lib/bill-view";
import type { ParsedReceipt } from "@/lib/sumopod-parser";
import type { ManagedBillPayload } from "@/server/bills/service";
import type { UploadPurpose } from "@/lib/uploads";
import { ApiClientError, apiRequest, isAbortError } from "./api";

export function createBill(payload: unknown): Promise<{ slug: string; hostToken: string }> {
  return apiRequest("/api/bills", { method: "POST", json: payload });
}

const billPath = (slug: string) => `/api/bills/${encodeURIComponent(slug)}`;
const participantPath = (slug: string, participantId: string) =>
  `${billPath(slug)}/participants/${encodeURIComponent(participantId)}`;

/** Without a token the server falls back to the login session of the bill's owner. */
const hostHeaders = (token: string | null): Record<string, string> =>
  token ? { Authorization: `Bearer ${token}` } : {};

export function fetchManagedBill(
  slug: string,
  token: string | null,
  signal?: AbortSignal
): Promise<ManagedBillPayload> {
  return apiRequest(`${billPath(slug)}/manage`, { headers: hostHeaders(token), signal });
}

export function updateParticipantStatus(
  slug: string,
  token: string | null,
  participantId: string,
  status: PaymentStatus
): Promise<{ status: PaymentStatus; paidAt: string | null }> {
  return apiRequest(`${participantPath(slug, participantId)}/status`, {
    method: "PATCH",
    headers: hostHeaders(token),
    json: { status },
  });
}

export function deleteBill(slug: string): Promise<{ imagesLeft: number }> {
  return apiRequest(billPath(slug), { method: "DELETE" });
}

export function claimPayment(
  slug: string,
  participantId: string,
  proofImageKey: string | null
): Promise<{ status: PaymentStatus; hasProof: boolean }> {
  return apiRequest(`${participantPath(slug, participantId)}/claim`, {
    method: "POST",
    json: { proofImageKey },
  });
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
