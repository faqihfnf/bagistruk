import type { BillRecord } from "@/lib/bill-view";

/** A small stored bill: 3 people, one item shared by all, one EQUAL fee. Expires 2027-03-24. */
export function billRecord(overrides: Partial<BillRecord> = {}): BillRecord {
  return {
    id: "bill-1",
    slug: "makan-siang-abcd2345",
    title: "Makan Siang",
    merchantName: "Warung Bu Sri",
    receiptImageKey: null,
    paymentMethodLabel: "BCA",
    paymentAccountNumber: "1234567890",
    paymentAccountName: "Host",
    qrisRawPayload: null,
    qrisImageKey: null,
    receiptGrandTotal: 31_000,
    createdAt: new Date("2026-12-24T05:00:00Z"),
    expiresAt: new Date("2027-03-24T05:00:00Z"),
    items: [
      { id: "i1", name: "Tahu Mendoan", qty: 1, lineTotal: 10_000 },
      { id: "i2", name: "Es Teh", qty: 1, lineTotal: 5_000 },
      { id: "i3", name: "Nasi Goreng", qty: 1, lineTotal: 13_000 },
    ],
    adjustments: [{ id: "a1", type: "FEE", label: "Ongkir", amount: 3_000, allocation: "EQUAL" }],
    participants: [
      { id: "p1", name: "Rina", avatarColor: "#FDE047", isHost: false, paymentStatus: "PAID", proofImageKey: null, paidAt: new Date("2026-12-24T06:00:00Z") },
      { id: "p2", name: "Dimas", avatarColor: "#86EFAC", isHost: false, paymentStatus: "PENDING", proofImageKey: "proofs/x.webp", paidAt: null },
      { id: "p3", name: "Budi", avatarColor: "#93C5FD", isHost: false, paymentStatus: "UNPAID", proofImageKey: null, paidAt: null },
    ],
    assignments: [
      { billItemId: "i1", participantId: "p1", shareWeight: 1 },
      { billItemId: "i1", participantId: "p2", shareWeight: 1 },
      { billItemId: "i1", participantId: "p3", shareWeight: 1 },
      { billItemId: "i2", participantId: "p1", shareWeight: 1 },
      { billItemId: "i2", participantId: "p3", shareWeight: 1 },
      { billItemId: "i3", participantId: "p2", shareWeight: 1 },
    ],
    ...overrides,
  };
}
