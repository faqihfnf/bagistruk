import { describe, expect, it } from "vitest";
import {
  allocateLargestRemainder,
  calculateSplit,
  type BillAdjustmentInput,
  type BillItemInput,
  type ItemAssignmentInput,
  type ParticipantInput,
  type SplitSummaryResult,
} from "./split-calculator";

const people = (...names: string[]): ParticipantInput[] =>
  names.map((name, index) => ({ id: `p${index + 1}`, name }));

const item = (id: string, lineTotal: number): BillItemInput => ({ id, name: id, lineTotal });

const assign = (billItemId: string, ...participantIds: string[]): ItemAssignmentInput[] =>
  participantIds.map((participantId) => ({ billItemId, participantId }));

const fee = (
  amount: number,
  allocation: BillAdjustmentInput["allocation"] = "PROPORTIONAL"
): BillAdjustmentInput => ({ id: `fee-${amount}-${allocation}`, type: "FEE", label: "Biaya", amount, allocation });

const discount = (
  amount: number,
  allocation: BillAdjustmentInput["allocation"] = "PROPORTIONAL"
): BillAdjustmentInput => ({
  id: `disc-${amount}-${allocation}`,
  type: "DISCOUNT",
  label: "Voucher",
  amount,
  allocation,
});

function expectEveryCardConsistent(result: SplitSummaryResult) {
  for (const p of result.participants) {
    expect(p.itemSubtotal + p.feeShare - p.discountShare).toBe(p.finalTotal);
    expect(p.finalTotal).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(p.finalTotal)).toBe(true);
  }
}

const totalOf = (values: number[]) => values.reduce((sum, value) => sum + value, 0);

describe("allocateLargestRemainder", () => {
  it("splits Rp10.000 between three people without losing a rupiah", () => {
    const result = allocateLargestRemainder(10_000, { a: 1, b: 1, c: 1 }, ["a", "b", "c"]);
    expect(result).toEqual({ a: 3334, b: 3333, c: 3333 });
  });

  it("breaks remainder ties by the original key order", () => {
    const result = allocateLargestRemainder(2, { a: 1, b: 1, c: 1 }, ["c", "b", "a"]);
    expect(result).toEqual({ c: 1, b: 1, a: 0 });
  });

  it("gives the leftover rupiah to the largest fractional remainder", () => {
    const result = allocateLargestRemainder(100, { a: 1, b: 2, c: 3 }, ["a", "b", "c"]);
    expect(result).toEqual({ a: 17, b: 33, c: 50 });
  });

  it("returns zeros for a zero total or when every weight is zero or negative", () => {
    expect(allocateLargestRemainder(0, { a: 1, b: 1 }, ["a", "b"])).toEqual({ a: 0, b: 0 });
    expect(allocateLargestRemainder(500, { a: 0, b: -3 }, ["a", "b"])).toEqual({ a: 0, b: 0 });
  });

  it("ignores negative weights instead of handing out negative money", () => {
    const result = allocateLargestRemainder(1000, { a: -5, b: 1 }, ["a", "b"]);
    expect(result).toEqual({ a: 0, b: 1000 });
  });
});

describe("calculateSplit", () => {
  it("shares a Rp10.000 item between three people and still sums to exactly Rp10.000", () => {
    const participants = people("Rina", "Dimas", "Budi");
    const result = calculateSplit(
      [item("mendoan", 10_000)],
      [],
      participants,
      assign("mendoan", "p1", "p2", "p3")
    );

    expect(result.participants.map((p) => p.finalTotal)).toEqual([3334, 3333, 3333]);
    expect(result.participantsTotalSum).toBe(10_000);
    expect(result.computedGrandTotal).toBe(10_000);
    expect(result.participants.every((p) => p.lines[0].sharedBy === 3)).toBe(true);
    expectEveryCardConsistent(result);
  });

  it("matches the GoFood reference bill to the rupiah (fees, voucher, shared items)", () => {
    const participants = people("Faqih", "Rina", "Dimas", "Budi");
    const items = [
      item("ayam", 42_000),
      item("nasgor", 38_000),
      item("mie", 36_000),
      item("mendoan", 25_000),
      item("esteh", 16_000),
    ];
    const assignments = [
      ...assign("ayam", "p1"),
      ...assign("nasgor", "p2"),
      ...assign("mie", "p3"),
      ...assign("mendoan", "p1", "p2", "p3", "p4"),
      ...assign("esteh", "p1", "p4"),
    ];
    const adjustments = [fee(14_000, "EQUAL"), fee(11_500), discount(20_000)];

    const result = calculateSplit(items, adjustments, participants, assignments);

    expect(result.itemsTotal).toBe(157_000);
    expect(result.feesTotal).toBe(25_500);
    expect(result.discountsTotal).toBe(20_000);
    expect(result.computedGrandTotal).toBe(162_500);
    expect(result.participantsTotalSum).toBe(162_500);
    expect(totalOf(result.participants.map((p) => p.itemSubtotal))).toBe(157_000);
    expect(totalOf(result.participants.map((p) => p.feeShare))).toBe(25_500);
    expect(totalOf(result.participants.map((p) => p.discountShare))).toBe(20_000);
    expectEveryCardConsistent(result);
  });

  it("splits EQUAL fees only among participants who actually ordered something", () => {
    const participants = people("Rina", "Dimas", "Penonton");
    const result = calculateSplit(
      [item("a", 30_000), item("b", 10_000)],
      [fee(9_000, "EQUAL")],
      participants,
      [...assign("a", "p1"), ...assign("b", "p2")]
    );

    expect(result.participants.map((p) => p.feeShare)).toEqual([4500, 4500, 0]);
    expect(result.participants[2].finalTotal).toBe(0);
    expectEveryCardConsistent(result);
  });

  it("splits PROPORTIONAL fees by each person's item subtotal", () => {
    const participants = people("Rina", "Dimas");
    const result = calculateSplit(
      [item("a", 75_000), item("b", 25_000)],
      [fee(10_000)],
      participants,
      [...assign("a", "p1"), ...assign("b", "p2")]
    );

    expect(result.participants.map((p) => p.feeShare)).toEqual([7500, 2500]);
    expect(result.participantsTotalSum).toBe(110_000);
  });

  it("reports unassigned items and keeps them out of everyone's total", () => {
    const participants = people("Rina", "Dimas");
    const result = calculateSplit(
      [item("a", 20_000), item("b", 15_000), item("c", 7_000)],
      [fee(4_000)],
      participants,
      [...assign("a", "p1"), ...assign("b", "p2")]
    );

    expect(result.unassignedItemIds).toEqual(["c"]);
    expect(result.unassignedItemsTotal).toBe(7_000);
    expect(result.assignedItemsTotal).toBe(35_000);
    expect(result.computedGrandTotal).toBe(46_000);
    expect(result.participantsTotalSum).toBe(39_000);
    expectEveryCardConsistent(result);
  });

  it("treats every item as unassigned when nobody has been picked yet", () => {
    const result = calculateSplit([item("a", 12_000)], [fee(1_000)], people("Rina", "Dimas"), []);

    expect(result.unassignedItemIds).toEqual(["a"]);
    expect(result.participantsTotalSum).toBe(1_000);
    expect(result.participants.map((p) => p.feeShare)).toEqual([500, 500]);
  });

  it("ignores assignments that point at a participant who was removed", () => {
    const result = calculateSplit(
      [item("a", 9_000)],
      [],
      people("Rina"),
      [...assign("a", "p1"), ...assign("a", "ghost")]
    );

    expect(result.participants[0].finalTotal).toBe(9_000);
    expect(result.participants[0].lines[0].sharedBy).toBe(1);
  });

  it("honours share weights (one person takes two portions of a shared item)", () => {
    const participants = people("Rina", "Dimas");
    const result = calculateSplit(
      [item("pizza", 90_000)],
      [],
      participants,
      [
        { billItemId: "pizza", participantId: "p1", shareWeight: 2 },
        { billItemId: "pizza", participantId: "p2", shareWeight: 1 },
      ]
    );

    expect(result.participants.map((p) => p.finalTotal)).toEqual([60_000, 30_000]);
  });

  it("moves an EQUAL voucher's overflow off a cheap order instead of hiding it", () => {
    // Rp20.000 split equally would give Rina Rp10.000 off a Rp5.000 order.
    const participants = people("Rina", "Dimas");
    const result = calculateSplit(
      [item("es-teh", 5_000), item("steak", 95_000)],
      [discount(20_000, "EQUAL")],
      participants,
      [...assign("es-teh", "p1"), ...assign("steak", "p2")]
    );

    expect(result.participants.map((p) => p.discountShare)).toEqual([5_000, 15_000]);
    expect(result.participants.map((p) => p.finalTotal)).toEqual([0, 80_000]);
    expect(result.participantsTotalSum).toBe(80_000);
    expect(result.participantsTotalSum).toBe(result.computedGrandTotal);
    expectEveryCardConsistent(result);
  });

  it("keeps a large proportional voucher exact when fees are EQUAL", () => {
    const participants = people("Rina", "Dimas", "Budi");
    const result = calculateSplit(
      [item("a", 8_000), item("b", 60_000), item("c", 32_000)],
      [fee(15_000, "EQUAL"), discount(90_000)],
      participants,
      [...assign("a", "p1"), ...assign("b", "p2"), ...assign("c", "p3")]
    );

    expect(result.computedGrandTotal).toBe(25_000);
    expect(result.participantsTotalSum).toBe(25_000);
    expect(totalOf(result.participants.map((p) => p.discountShare))).toBe(90_000);
    expectEveryCardConsistent(result);
  });

  it("never charges anyone below zero when the discount exceeds the whole bill", () => {
    const result = calculateSplit(
      [item("a", 4_000), item("b", 6_000)],
      [discount(15_000)],
      people("Rina", "Dimas"),
      [...assign("a", "p1"), ...assign("b", "p2")]
    );

    expect(result.participants.map((p) => p.finalTotal)).toEqual([0, 0]);
    expect(result.participants.map((p) => p.discountShare)).toEqual([4_000, 6_000]);
    expect(result.computedGrandTotal).toBe(-5_000);
    expectEveryCardConsistent(result);
  });

  it("holds every invariant across 2.000 random fully assigned bills", () => {
    let seed = 20261224;
    const random = () => {
      seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
      return seed / 4_294_967_296;
    };
    const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));

    for (let run = 0; run < 2_000; run++) {
      const participants = people(...Array.from({ length: between(1, 6) }, (_, i) => `P${i}`));
      const items = Array.from({ length: between(1, 8) }, (_, i) =>
        item(`i${i}`, between(1, 300) * 500 + between(0, 999))
      );
      const assignments = items.flatMap((it) => {
        const shuffled = [...participants].sort(() => random() - 0.5);
        return shuffled.slice(0, between(1, participants.length)).map((p) => ({
          billItemId: it.id,
          participantId: p.id,
          shareWeight: between(1, 4) === 1 ? 2 : 1,
        }));
      });
      const adjustments = Array.from({ length: between(0, 4) }, (_, i) => ({
        id: `adj${i}`,
        type: between(0, 1) === 0 ? ("FEE" as const) : ("DISCOUNT" as const),
        label: "x",
        amount: between(1, 60_000),
        allocation: between(0, 1) === 0 ? ("EQUAL" as const) : ("PROPORTIONAL" as const),
      }));

      const result = calculateSplit(items, adjustments, participants, assignments);

      expectEveryCardConsistent(result);
      expect(totalOf(result.participants.map((p) => p.itemSubtotal))).toBe(result.itemsTotal);
      expect(totalOf(result.participants.map((p) => p.feeShare))).toBe(result.feesTotal);
      if (result.computedGrandTotal >= 0) {
        expect(result.participantsTotalSum).toBe(result.computedGrandTotal);
        expect(totalOf(result.participants.map((p) => p.discountShare))).toBe(result.discountsTotal);
      }
    }
  });

  it("works on a receipt with no participants, for review-screen totals", () => {
    const result = calculateSplit(
      [item("a", 50_000), item("b", 20_000)],
      [fee(7_000), discount(10_000)],
      [],
      []
    );

    expect(result.computedGrandTotal).toBe(67_000);
    expect(result.participants).toEqual([]);
  });
});
