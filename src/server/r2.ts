import { AwsV4Signer } from "aws4fetch";
import { getR2Config } from "./env";

const UPLOAD_URL_TTL_SECONDS = 5 * 60;
const VIEW_URL_TTL_SECONDS = 6 * 60 * 60;

function objectUrl(key: string): { url: URL; config: ReturnType<typeof getR2Config> } {
  const config = getR2Config();
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  const url = new URL(
    `https://${config.accountId}.r2.cloudflarestorage.com/${config.bucketName}/${encodedKey}`
  );
  return { url, config };
}

async function presign(
  method: "PUT" | "GET",
  key: string,
  ttlSeconds: number,
  headers: Record<string, string> = {}
): Promise<string> {
  const { url, config } = objectUrl(key);
  url.searchParams.set("X-Amz-Expires", String(ttlSeconds));

  const signer = new AwsV4Signer({
    method,
    url: url.toString(),
    headers,
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: "auto",
    signQuery: true,
    // Sign content-type and content-length too, so the browser cannot upload a different
    // type or a larger file than the one the server approved.
    allHeaders: true,
  });
  const signed = await signer.sign();
  return signed.url.toString();
}

export async function createUploadUrl(params: {
  key: string;
  contentType: string;
  contentLength: number;
}): Promise<{ url: string; expiresIn: number }> {
  const url = await presign("PUT", params.key, UPLOAD_URL_TTL_SECONDS, {
    "content-type": params.contentType,
    "content-length": String(params.contentLength),
  });
  return { url, expiresIn: UPLOAD_URL_TTL_SECONDS };
}

/** Short-lived read URL; the bucket itself stays private. */
export function createViewUrl(key: string): Promise<string> {
  return presign("GET", key, VIEW_URL_TTL_SECONDS);
}

/** Removes one object now instead of waiting for the 30-day lifecycle rule. A missing object is fine. */
const R2_DELETE_TIMEOUT_MS = 10_000;

/** Removes one object; an object that is already gone counts as deleted. */
export async function deleteObject(key: string): Promise<void> {
  const { url, config } = objectUrl(key);
  const signer = new AwsV4Signer({
    method: "DELETE",
    url: url.toString(),
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  const signed = await signer.sign();
  // A hung R2 call must not hold the user's delete request open; the lifecycle rule is the backstop.
  const response = await fetch(signed.url, {
    method: "DELETE",
    headers: signed.headers,
    signal: AbortSignal.timeout(R2_DELETE_TIMEOUT_MS),
  });
  if (!response.ok && response.status !== 404) {
    throw new Error(`R2 menolak penghapusan ${key} (status ${response.status}).`);
  }
}
