import { z } from "zod";

export const ParsedReceiptSchema = z.object({
  merchant_name: z.string().default("Struk Tanpa Nama"),
  receipt_date: z.string().nullable().default(null),
  source_type: z
    .enum(["restaurant_receipt", "food_delivery_screenshot", "other"])
    .default("other"),
  items: z
    .array(
      z.object({
        name: z.string().min(1),
        qty: z.number().int().positive().default(1),
        unit_price: z.number().int().nonnegative(),
        line_total: z.number().int().nonnegative(),
        confidence: z.enum(["high", "low"]).default("high"),
      })
    )
    .default([]),
  fees: z
    .array(
      z.object({
        label: z.string().min(1),
        amount: z.number().int().nonnegative(),
        allocation: z.enum(["proportional", "equal"]).default("proportional"),
      })
    )
    .default([]),
  discounts: z
    .array(
      z.object({
        label: z.string().min(1),
        amount: z.number().int().nonnegative(),
        allocation: z.enum(["proportional", "equal"]).default("proportional"),
      })
    )
    .default([]),
  receipt_grand_total: z.number().int().nonnegative().default(0),
});

export type ParsedReceipt = z.infer<typeof ParsedReceiptSchema>;

export const RECEIPT_VISION_SYSTEM_PROMPT = `Kamu adalah ekstraktor data struk restoran dan screenshot pesanan makanan online di Indonesia (GoFood, GrabFood, ShopeeFood).

ATURAN WAJIB:
1. Kembalikan HANYA JSON valid sesuai skema. Tanpa markdown fence, tanpa teks penjelasan.
2. Seluruh harga WAJIB berupa integer Rupiah bulat (contoh: 42000, bukan "Rp42.000" atau 42.000).
3. KHUSUS SCREENSHOT GOFOOD/GRABFOOD/SHOPEEFOOD:
   - ABAIKAN harga coret (strikethrough). Ambil harga efektif yang benar-benar ditagihkan pada baris item.
   - Pisahkan biaya pengiriman/ongkir, biaya layanan, biaya bungkus, PB1/pajak, dan service charge ke dalam array "fees".
   - Untuk ongkir gunakan allocation "equal"; untuk pajak/service/biaya layanan gunakan allocation "proportional".
   - Pisahkan seluruh voucher, promo ongkir, atau diskon total ke dalam array "discounts" dengan nilai integer POSITIF (bukan negatif).
4. Jika teks item atau angkanya buram, terpotong, atau meragukan, isi confidence dengan "low".
5. Jangan mengarang item yang tidak terlihat di gambar. Baca "receipt_grand_total" persis seperti angka total akhir yang tertera di struk.

SKEMA JSON:
{
  "merchant_name": "string",
  "receipt_date": "YYYY-MM-DD | null",
  "source_type": "restaurant_receipt | food_delivery_screenshot | other",
  "items": [
    { "name": "string", "qty": 1, "unit_price": 25000, "line_total": 25000, "confidence": "high" }
  ],
  "fees": [
    { "label": "PB1 / Ongkir / Biaya Layanan", "amount": 12000, "allocation": "proportional" }
  ],
  "discounts": [
    { "label": "Voucher Promo", "amount": 15000, "allocation": "proportional" }
  ],
  "receipt_grand_total": 145000
}`;

export type SumopodErrorKind =
  | "network"
  | "timeout"
  | "http"
  | "empty"
  | "invalid_json"
  | "schema";

/** Typed failure so callers can tell "service down" apart from "receipt unreadable". */
export class SumopodError extends Error {
  readonly kind: SumopodErrorKind;
  readonly status?: number;

  constructor(kind: SumopodErrorKind, message: string, options?: { status?: number; cause?: unknown }) {
    super(message, { cause: options?.cause });
    this.name = "SumopodError";
    this.kind = kind;
    this.status = options?.status;
  }
}

interface ParseReceiptParams {
  imageDataUrl: string; // data:image/webp;base64,... atau data:image/jpeg;base64,...
  apiKey: string;
  baseUrl: string;
  model: string;
  signal?: AbortSignal;
}

export async function parseReceiptWithSumopod({
  imageDataUrl,
  apiKey,
  baseUrl,
  model,
  signal,
}: ParseReceiptParams): Promise<ParsedReceipt> {
  const endpoint = `${baseUrl.replace(/\/$/, "")}/chat/completions`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: RECEIPT_VISION_SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Ekstrak seluruh item, biaya, diskon, dan grand total dari struk ini ke JSON.",
              },
              {
                type: "image_url",
                image_url: { url: imageDataUrl },
              },
            ],
          },
        ],
      }),
    });
  } catch (cause) {
    const timedOut = cause instanceof DOMException && cause.name === "TimeoutError";
    throw new SumopodError(
      timedOut ? "timeout" : "network",
      timedOut ? "Sumopod Vision tidak merespons tepat waktu." : "Gagal menghubungi Sumopod Vision.",
      { cause }
    );
  }

  if (!response.ok) {
    const errBody = await response
      .text()
      .catch((cause: unknown) => `(body tidak terbaca: ${String(cause)})`);
    throw new SumopodError(
      "http",
      `Sumopod Vision request failed (${response.status}): ${errBody.slice(0, 200)}`,
      { status: response.status }
    );
  }

  let payload: { choices?: Array<{ message?: { content?: string } }> };
  try {
    payload = await response.json();
  } catch (cause) {
    throw new SumopodError("invalid_json", "Respons Sumopod bukan JSON yang valid.", { cause });
  }

  const rawContent = payload.choices?.[0]?.message?.content;
  if (!rawContent) {
    throw new SumopodError("empty", "Respons AI kosong saat memindai struk.");
  }

  const cleaned = rawContent
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch (cause) {
    throw new SumopodError("invalid_json", "Hasil pindaian AI bukan JSON yang valid.", { cause });
  }

  const result = ParsedReceiptSchema.safeParse(parsedJson);
  if (!result.success) {
    throw new SumopodError("schema", "Hasil pindaian AI tidak sesuai skema struk.", {
      cause: result.error,
    });
  }
  return result.data;
}
