import { describe, expect, it } from "vitest";
import { billRecord as record } from "@/test/bill-record";
import { buildBillView, computeProgress } from "./bill-view";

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

describe("computeProgress", () => {
  it("leaves the host's own share out of counts and money", () => {
    const progress = computeProgress([
      { isHost: true, status: "PAID", finalTotal: 30_000 },
      { isHost: false, status: "PAID", finalTotal: 20_000 },
      { isHost: false, status: "PENDING", finalTotal: 25_000 },
      { isHost: false, status: "UNPAID", finalTotal: 15_000 },
    ]);
    expect(progress).toEqual({ totalCount: 3, paidCount: 1, pendingCount: 1, collected: 20_000, outstanding: 40_000 });
  });
});
