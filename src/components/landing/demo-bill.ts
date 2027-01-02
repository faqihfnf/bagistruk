import { AVATAR_COLORS, emptyDraft, type BillDraft } from "@/lib/bill-draft";
import { buildBillView, type ParticipantView } from "@/lib/bill-view";

/**
 * One example bill shared by the landing demo, the friend-view preview and the reminder preview.
 * Every figure shown for it comes from the app's own reducer and split calculator, never typed here.
 */
export const DEMO_TITLE = "Makan Siang Tim";
export const DEMO_MERCHANT = "Contoh: pesanan GoFood";

const PEOPLE = [
  { id: "kamu", name: "Kamu", avatarColor: AVATAR_COLORS[0], isHost: true },
  { id: "rika", name: "Rika", avatarColor: AVATAR_COLORS[1], isHost: false },
  { id: "maryam", name: "Maryam", avatarColor: AVATAR_COLORS[2], isHost: false },
];

const ITEMS = [
  { id: "ayam", name: "Ayam Bakar Madu", qty: 1, lineTotal: 42_000, confidence: "HIGH" as const },
  { id: "nasgor", name: "Nasi Goreng Kampung", qty: 1, lineTotal: 38_000, confidence: "HIGH" as const },
  { id: "mie", name: "Mie Goreng Jawa", qty: 1, lineTotal: 36_000, confidence: "HIGH" as const },
  { id: "esteh", name: "Es Teh Manis", qty: 3, lineTotal: 24_000, confidence: "HIGH" as const },
];

const ADJUSTMENTS = [
  { id: "ongkir", type: "FEE" as const, label: "Ongkir dan biaya layanan", amount: 15_000, allocation: "PROPORTIONAL" as const },
  { id: "voucher", type: "DISCOUNT" as const, label: "Voucher", amount: 20_000, allocation: "PROPORTIONAL" as const },
];

/** Who ordered what in the example; the shared drink shows the ÷3 split. */
const ASSIGNMENTS: Record<string, string[]> = {
  ayam: ["kamu"],
  nasgor: ["rika"],
  mie: ["maryam"],
  esteh: ["kamu", "rika", "maryam"],
};

export function demoDraft(): BillDraft {
  return {
    ...emptyDraft(),
    title: DEMO_TITLE,
    merchantName: DEMO_MERCHANT,
    items: ITEMS.map((item) => ({ ...item })),
    adjustments: ADJUSTMENTS.map((adjustment) => ({ ...adjustment })),
    participants: PEOPLE.map((person) => ({ ...person })),
    assignments: Object.fromEntries(Object.entries(ASSIGNMENTS).map(([item, ids]) => [item, [...ids]])),
  };
}

// Fixed dates keep the server and browser renders identical.
const CREATED = new Date("2026-01-01T05:00:00Z");
const EXPIRES = new Date("2026-01-31T05:00:00Z");

/** What a friend sees for the example bill, built by the same function as the real /b/[slug] page. */
export function demoFriendView(participantId: string): { participant: ParticipantView; total: number } {
  const view = buildBillView(
    {
      id: "contoh",
      slug: "contoh",
      title: DEMO_TITLE,
      merchantName: DEMO_MERCHANT,
      receiptImageKey: null,
      paymentMethodLabel: "BCA",
      paymentAccountNumber: "1234567890",
      paymentAccountName: "Nama Kamu",
      qrisRawPayload: null,
      qrisImageKey: null,
      receiptGrandTotal: 0,
      createdAt: CREATED,
      expiresAt: EXPIRES,
      items: ITEMS,
      adjustments: ADJUSTMENTS,
      participants: PEOPLE.map((person) => ({
        ...person,
        paymentStatus: person.isHost ? ("PAID" as const) : ("UNPAID" as const),
        proofImageKey: null,
        paidAt: null,
      })),
      assignments: Object.entries(ASSIGNMENTS).flatMap(([billItemId, ids]) =>
        ids.map((id) => ({ billItemId, participantId: id, shareWeight: 1 }))
      ),
    },
    CREATED
  );
  const participant = view.participants.find((p) => p.id === participantId);
  if (!participant) throw new Error(`Peserta contoh ${participantId} tidak ada.`);
  return { participant, total: view.totals.computed };
}
