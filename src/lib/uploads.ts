export const UPLOAD_PURPOSES = ["receipt", "qris", "proof"] as const;
export type UploadPurpose = (typeof UPLOAD_PURPOSES)[number];

export const UPLOAD_CONTENT_TYPES = ["image/webp", "image/jpeg", "image/png"] as const;
export type UploadContentType = (typeof UPLOAD_CONTENT_TYPES)[number];

/** Compressed images are well under this; the limit is signed into the upload URL. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const KEY_PREFIX: Record<UploadPurpose, string> = {
  receipt: "receipts",
  qris: "qris",
  proof: "proofs",
};

const EXTENSION: Record<UploadContentType, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export function buildObjectKey(
  purpose: UploadPurpose,
  contentType: UploadContentType,
  id: string,
  now: Date
): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${KEY_PREFIX[purpose]}/${year}/${month}/${id}.${EXTENSION[contentType]}`;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** Only keys minted by /api/uploads for that purpose are accepted when saving a bill or proof. */
export function isObjectKeyFor(purpose: UploadPurpose, key: string): boolean {
  const pattern = new RegExp(`^${KEY_PREFIX[purpose]}/\\d{4}/\\d{2}/${UUID}\\.(webp|jpg|png)$`);
  return pattern.test(key);
}
