import { ZodError, type ZodType } from "zod";
import { MissingEnvError } from "./env";

export type ApiErrorCode =
  | "ENV_MISSING"
  | "INVALID_INPUT"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "GONE"
  | "RATE_LIMITED"
  | "QUOTA_EXCEEDED"
  | "AI_UNAVAILABLE"
  | "AI_UNREADABLE"
  | "INTERNAL";

export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string; missing?: string[] };
}

export class HttpError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  /** Extra response headers, such as Retry-After on a 429. */
  readonly headers: Record<string, string>;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    options?: { cause?: unknown; headers?: Record<string, string> }
  ) {
    super(message, options?.cause === undefined ? undefined : { cause: options.cause });
    this.name = "HttpError";
    this.status = status;
    this.code = code;
    this.headers = options?.headers ?? {};
  }
}

export function jsonError(
  status: number,
  body: ApiErrorBody["error"],
  headers: Record<string, string> = {}
): Response {
  return Response.json({ error: body } satisfies ApiErrorBody, {
    status,
    headers: { ...headers, "Cache-Control": "no-store" },
  });
}

function describeZodIssue(error: ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Data yang dikirim tidak valid.";
  const path = issue.path.join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}

/** Maps any thrown value to a JSON error response; unexpected errors are logged, never swallowed. */
export function toErrorResponse(error: unknown, context: string): Response {
  if (error instanceof MissingEnvError) {
    return jsonError(503, { code: "ENV_MISSING", message: error.message, missing: error.missing });
  }
  if (error instanceof HttpError) {
    return jsonError(error.status, { code: error.code, message: error.message }, error.headers);
  }
  if (error instanceof ZodError) {
    return jsonError(400, { code: "INVALID_INPUT", message: describeZodIssue(error) });
  }

  console.error(`[${context}]`, error);
  return jsonError(500, {
    code: "INTERNAL",
    message: "Terjadi kesalahan di server. Coba lagi sebentar lagi.",
  });
}

export async function readJsonBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch (cause) {
    throw new HttpError(400, "INVALID_INPUT", "Body request harus berupa JSON yang valid.", { cause });
  }
  return schema.parse(raw);
}

export function readBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}
