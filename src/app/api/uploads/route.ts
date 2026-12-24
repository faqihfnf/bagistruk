import { z } from "zod";
import {
  MAX_UPLOAD_BYTES,
  UPLOAD_CONTENT_TYPES,
  UPLOAD_PURPOSES,
  buildObjectKey,
} from "@/lib/uploads";
import { readJsonBody, toErrorResponse } from "@/server/http";
import { createUploadUrl } from "@/server/r2";

const uploadRequestSchema = z.object({
  purpose: z.enum(UPLOAD_PURPOSES),
  contentType: z.enum(UPLOAD_CONTENT_TYPES, {
    message: "Format gambar harus WebP, JPEG, atau PNG.",
  }),
  contentLength: z
    .number()
    .int()
    .positive()
    .max(MAX_UPLOAD_BYTES, "Ukuran gambar maksimal 10 MB setelah dikompres."),
});

export async function POST(request: Request) {
  try {
    const input = await readJsonBody(request, uploadRequestSchema);
    const key = buildObjectKey(input.purpose, input.contentType, crypto.randomUUID(), new Date());
    const upload = await createUploadUrl({
      key,
      contentType: input.contentType,
      contentLength: input.contentLength,
    });

    return Response.json(
      {
        key,
        uploadUrl: upload.url,
        expiresIn: upload.expiresIn,
        headers: { "Content-Type": input.contentType },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return toErrorResponse(error, "POST /api/uploads");
  }
}
