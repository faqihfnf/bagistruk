export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code: string, status: number, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function errorMessage(error: unknown, fallback = "Terjadi kesalahan. Coba lagi."): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  json?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

/** fetch wrapper that turns network failures and `{ error }` bodies into ApiClientError. */
export async function apiRequest<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", json, headers = {}, signal } = options;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      signal,
      headers: json === undefined ? headers : { "Content-Type": "application/json", ...headers },
      body: json === undefined ? undefined : JSON.stringify(json),
    });
  } catch (cause) {
    if (isAbortError(cause)) throw cause;
    throw new ApiClientError(
      "Koneksi terputus. Periksa internet lalu coba lagi.",
      "NETWORK",
      0,
      { cause }
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch (cause) {
    throw new ApiClientError(
      `Respons server tidak bisa dibaca (status ${response.status}). Coba lagi.`,
      "BAD_RESPONSE",
      response.status,
      { cause }
    );
  }

  if (!response.ok) {
    const error = (body as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiClientError(
      error?.message ?? `Permintaan gagal (status ${response.status}). Coba lagi.`,
      error?.code ?? "UNKNOWN",
      response.status
    );
  }
  return body as T;
}
