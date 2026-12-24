import { describe, expect, it } from "vitest";
import { buildBillView, type BillRecord } from "./bill-view";

function record(overrides: Partial<BillRecord> = {}): BillRecord {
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
      { id: "p1", name: "Rina", avatarColor: "#FDE047", paymentStatus: "PAID", proofImageKey: null, paidAt: new Date("2026-12-24T06:00:00Z") },
      { id: "p2", name: "Dimas", avatarColor: "#86EFAC", paymentStatus: "PENDING", proofImageKey: "proofs/x.webp", paidAt: null },
      { id: "p3", name: "Budi", avatarColor: "#93C5FD", paymentStatus: "UNPAID", proofImageKey: null, paidAt: null },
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

describe("buildBillView", () => {
  it("gives every participant integer lines that add up to their subtotal", () => {
    const view = buildBillView(record());

    for (const p of view.participants) {
      expect(p.lines.every((line) => Number.isInteger(line.amount))).toBe(true);
      expect(p.lines.reduce((sum, line) => sum + line.amount, 0)).toBe(p.itemSubtotal);
      expect(p.itemSubtotal + p.feeShare - p.discountShare).toBe(p.finalTotal);
    }
    expect(view.participants.reduce((sum, p) => sum + p.finalTotal, 0)).toBe(view.totals.computed);
  });

  it("summarises payment progress from PAID participants only", () => {
    const view = buildBillView(record());
    const rina = view.participants[0];

    expect(view.progress).toEqual({
      totalCount: 3,
      paidCount: 1,
      pendingCount: 1,
      collected: rina.finalTotal,
      outstanding: view.totals.computed - rina.finalTotal,
    });
    expect(view.participants[1].hasProof).toBe(true);
    expect(rina.paidAt).toBe("2026-12-24T06:00:00.000Z");
  });

  it("flags expired bills and hides storage keys from the view", () => {
    const view = buildBillView(
      record({ qrisImageKey: "qris/2026/12/x.png" }),
      new Date("2027-04-01T00:00:00Z")
    );

    expect(view.isExpired).toBe(true);
    expect(view.payment.hasQrisImage).toBe(true);
    expect(JSON.stringify(view)).not.toContain("qris/2026/12/x.png");
    expect(JSON.stringify(view)).not.toContain("proofs/x.webp");
  });
});
