import { describe, expect, it } from "vitest";
import { REMINDER_TONES, buildGroupSummary, buildReminderMessage, whatsappShareUrl } from "./wa-reminder";

const link = "https://bagistruk.example/b/makan-siang-k7m2p9xq";

describe("buildReminderMessage", () => {
  it.each(REMINDER_TONES.map((tone) => tone.value))("%s tone carries the exact amount and link", (tone) => {
    const message = buildReminderMessage({ tone, name: "Rina", title: "Makan Siang Tim", amount: 16_979, link });
    expect(message).toContain("Rina");
    expect(message).toContain("Rp16.979");
    expect(message).toContain(link);
    expect(message).not.toContain("—");
  });

  it("gives each tone its own wording", () => {
    const base = { name: "Rina", title: "Makan Siang Tim", amount: 10_000, link };
    const messages = new Set(REMINDER_TONES.map(({ value }) => buildReminderMessage({ ...base, tone: value })));
    expect(messages.size).toBe(REMINDER_TONES.length);
  });
});

describe("buildGroupSummary", () => {
  it("lists every participant with amount and status, then the link", () => {
    const text = buildGroupSummary({
      title: "Makan Siang Tim",
      total: 120_000,
      link,
      participants: [
        { name: "Faqih", finalTotal: 40_000, status: "PAID", isHost: false },
        { name: "Rina", finalTotal: 50_000, status: "PENDING", isHost: false },
        { name: "Dimas", finalTotal: 30_000, status: "UNPAID", isHost: false },
      ],
    });
    expect(text.split("\n")).toEqual([
      "*Patungan Makan Siang Tim*",
      "Total Rp120.000, 1 dari 3 orang sudah lunas.",
      "",
      "1. Faqih: Rp40.000 (lunas)",
      "2. Rina: Rp50.000 (menunggu konfirmasi)",
      "3. Dimas: Rp30.000 (belum bayar)",
      "",
      `Rincian dan tujuan transfer: ${link}`,
    ]);
  });
});

describe("buildGroupSummary with the host", () => {
  it("marks the host as the payer and counts only friends", () => {
    const text = buildGroupSummary({
      title: "Makan",
      total: 90_000,
      link,
      participants: [
        { name: "Faqih", finalTotal: 30_000, status: "PAID", isHost: true },
        { name: "Rina", finalTotal: 30_000, status: "PAID", isHost: false },
        { name: "Dimas", finalTotal: 30_000, status: "UNPAID", isHost: false },
      ],
    });
    expect(text).toContain("Total Rp90.000, 1 dari 2 orang sudah lunas.");
    expect(text).toContain("1. Faqih: Rp30.000 (yang bayar)");
  });
});

describe("whatsappShareUrl", () => {
  it("encodes line breaks and symbols so WhatsApp keeps the message intact", () => {
    expect(whatsappShareUrl("Halo & selamat\nRp10.000")).toBe(
      "https://wa.me/?text=Halo%20%26%20selamat%0ARp10.000"
    );
  });
});
