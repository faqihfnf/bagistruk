import { afterEach, describe, expect, it, vi } from "vitest";
import { SumopodError, parseReceiptWithSumopod } from "./sumopod-parser";

const params = {
  imageDataUrl: "data:image/webp;base64,AAAA",
  apiKey: "sk-test",
  baseUrl: "https://ai.example.test/v1/",
  model: "vision-model",
};

function aiReply(content: string | undefined, status = 200) {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status });
}

afterEach(() => vi.unstubAllGlobals());

describe("parseReceiptWithSumopod", () => {
  it("posts the image to the OpenAI-compatible endpoint and validates the JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      aiReply(
        '```json\n{"merchant_name":"Warung Bu Sri","items":[{"name":"Nasi Rames","qty":2,"unit_price":15000,"line_total":30000}],"fees":[{"label":"Ongkir","amount":8000,"allocation":"equal"}],"receipt_grand_total":38000}\n```'
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const receipt = await parseReceiptWithSumopod(params);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://ai.example.test/v1/chat/completions");
    expect(init.headers.Authorization).toBe("Bearer sk-test");
    expect(JSON.parse(init.body).messages[1].content[1].image_url.url).toBe(params.imageDataUrl);
    expect(receipt.items[0]).toMatchObject({ name: "Nasi Rames", line_total: 30000, confidence: "high" });
    expect(receipt.fees[0].allocation).toBe("equal");
    expect(receipt.discounts).toEqual([]);
    expect(receipt.receipt_grand_total).toBe(38000);
  });

  it("classifies upstream HTTP failures with their status", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("quota", { status: 429 })));
    await expect(parseReceiptWithSumopod(params)).rejects.toMatchObject({ kind: "http", status: 429 });
  });

  it("classifies prose instead of JSON as invalid_json", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(aiReply("Maaf, saya tidak bisa membaca struk ini.")));
    await expect(parseReceiptWithSumopod(params)).rejects.toMatchObject({ kind: "invalid_json" });
  });

  it("rejects formatted Rupiah strings instead of guessing numbers", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        aiReply('{"items":[{"name":"Kopi","qty":1,"unit_price":"Rp18.000","line_total":"Rp18.000"}]}')
      )
    );
    await expect(parseReceiptWithSumopod(params)).rejects.toMatchObject({ kind: "schema" });
  });

  it("classifies empty content and network failures", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(aiReply(undefined)));
    await expect(parseReceiptWithSumopod(params)).rejects.toMatchObject({ kind: "empty" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    const error = await parseReceiptWithSumopod(params).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(SumopodError);
    expect((error as SumopodError).kind).toBe("network");
  });

  it("reports a timeout when the abort signal fires", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("The operation timed out.", "TimeoutError"))
    );
    await expect(parseReceiptWithSumopod(params)).rejects.toMatchObject({ kind: "timeout" });
  });
});
