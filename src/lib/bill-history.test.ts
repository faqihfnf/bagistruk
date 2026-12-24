import { describe, expect, it } from "vitest";
import { filterHistory, historyStatus, summarizeHistory, type BillSummary } from "./bill-history";

const now = new Date("2026-12-25T05:00:00Z");

const bill = (overrides: Partial<BillSummary>): BillSummary => ({
  slug: "makan-abcd2345",
  title: "Makan siang",
  merchantName: "Ayam Bakar Mas Mono",
  total: 100_000,
  unpaidAmount: 50_000,
  participantCount: 4,
  paidCount: 2,
  pendingCount: 1,
  createdAt: "2026-12-20T05:00:00Z",
  expiresAt: "2027-01-19T05:00:00Z",
  ...overrides,
});

const live = bill({ slug: "live-aaaa2345", title: "Ngopi sore", merchantName: "Kopi Kenangan" });
const paid = bill({ slug: "paid-aaaa2345", unpaidAmount: 0, paidCount: 4, pendingCount: 0 });
const expired = bill({ slug: "old-aaaa2345", unpaidAmount: 30_000, paidCount: 3, expiresAt: "2026-12-01T00:00:00Z" });
const empty = bill({ slug: "empty-aaa2345", participantCount: 0, paidCount: 0, unpaidAmount: 0 });

describe("historyStatus", () => {
  it("is PAID only when everyone paid, even after expiry", () => {
    expect(historyStatus(paid, now)).toBe("PAID");
    expect(historyStatus({ ...paid, expiresAt: "2026-01-01T00:00:00Z" }, now)).toBe("PAID");
    expect(historyStatus(live, now)).toBe("PENDING");
    expect(historyStatus(expired, now)).toBe("EXPIRED");
    expect(historyStatus(empty, now)).toBe("PENDING");
  });
});

describe("summarizeHistory", () => {
  it("adds up what is still owed on live bills only", () => {
    expect(summarizeHistory([live, paid, expired], now)).toEqual({
      outstanding: 50_000,
      outstandingPeople: 2,
      activeCount: 1,
      paidCount: 1,
    });
  });

  it("starts from zero without bills", () => {
    expect(summarizeHistory([], now)).toEqual({ outstanding: 0, outstandingPeople: 0, activeCount: 0, paidCount: 0 });
  });
});

describe("filterHistory", () => {
  const all = [live, paid, expired];

  it("splits paid from not-yet-paid, keeping expired debts under pending", () => {
    expect(filterHistory(all, "PAID", "", now).map((b) => b.slug)).toEqual(["paid-aaaa2345"]);
    expect(filterHistory(all, "PENDING", "", now).map((b) => b.slug)).toEqual(["live-aaaa2345", "old-aaaa2345"]);
    expect(filterHistory(all, "ALL", "", now)).toHaveLength(3);
  });

  it("searches title and merchant, ignoring case and outer spaces", () => {
    expect(filterHistory(all, "ALL", "  KOPI ", now).map((b) => b.slug)).toEqual(["live-aaaa2345"]);
    expect(filterHistory(all, "ALL", "ngopi", now).map((b) => b.slug)).toEqual(["live-aaaa2345"]);
    expect(filterHistory(all, "PAID", "kopi", now)).toEqual([]);
  });
});
