import type { CreateBillInput } from "./schemas";

/** A valid create-bill payload; tests override pieces of it. */
export function validBillPayload(): Record<string, unknown> {
  return {
    title: "Makan Siang Tim",
    merchantName: "Ayam Bakar Mas Mono",
    receiptImageKey: null,
    receiptGrandTotal: 33_000,
    items: [
      { clientId: "i1", name: "Ayam Bakar", qty: 1, lineTotal: 20_000, confidence: "HIGH" },
      { clientId: "i2", name: "Tahu Mendoan", qty: 1, lineTotal: 10_000, confidence: "LOW" },
    ],
    adjustments: [{ type: "FEE", label: "Ongkir", amount: 3_000, allocation: "EQUAL" }],
    participants: [
      { clientId: "p1", name: "Rina", avatarColor: "#fde047" },
      { clientId: "p2", name: "Dimas", avatarColor: "#86EFAC" },
      { clientId: "p3", name: "Budi", avatarColor: "#93C5FD" },
    ],
    assignments: [
      { itemClientId: "i1", participantClientId: "p1" },
      { itemClientId: "i2", participantClientId: "p1" },
      { itemClientId: "i2", participantClientId: "p2" },
      { itemClientId: "i2", participantClientId: "p3" },
    ],
    payment: { methodLabel: "BCA", accountNumber: "541-098-2311", accountName: "Host" },
  };
}

export type { CreateBillInput };
