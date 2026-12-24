/** One bill in the host's dashboard, serializable for the client. */
export interface BillSummary {
  slug: string;
  title: string;
  merchantName: string | null;
  total: number;
  /** Sum of the shares not yet confirmed as paid (PENDING still counts as unpaid). */
  unpaidAmount: number;
  participantCount: number;
  paidCount: number;
  pendingCount: number;
  createdAt: string;
  expiresAt: string;
}

/** The dashboard shows at most this many bills; older ones stay reachable through their links. */
export const BILL_HISTORY_LIMIT = 100;

export type HistoryStatus = "PAID" | "PENDING" | "EXPIRED";
export type HistoryFilter = "ALL" | "PENDING" | "PAID";

export function historyStatus(bill: BillSummary, now: Date): HistoryStatus {
  if (bill.participantCount > 0 && bill.paidCount === bill.participantCount) return "PAID";
  if (new Date(bill.expiresAt).getTime() <= now.getTime()) return "EXPIRED";
  return "PENDING";
}

export interface HistoryStats {
  /** Money still owed on live bills. */
  outstanding: number;
  outstandingPeople: number;
  activeCount: number;
  paidCount: number;
}

/** Totals for the summary strip. Expired bills no longer accept claims, so they are left out. */
export function summarizeHistory(bills: BillSummary[], now: Date): HistoryStats {
  const stats: HistoryStats = { outstanding: 0, outstandingPeople: 0, activeCount: 0, paidCount: 0 };
  for (const bill of bills) {
    const status = historyStatus(bill, now);
    if (status === "PAID") stats.paidCount += 1;
    if (status !== "PENDING") continue;
    stats.activeCount += 1;
    stats.outstanding += bill.unpaidAmount;
    stats.outstandingPeople += bill.participantCount - bill.paidCount;
  }
  return stats;
}

/** "Menunggu pelunasan" keeps expired-but-unpaid bills, since that money is still owed. */
export function filterHistory(bills: BillSummary[], filter: HistoryFilter, query: string, now: Date): BillSummary[] {
  const needle = query.trim().toLocaleLowerCase("id-ID");
  return bills.filter((bill) => {
    const paid = historyStatus(bill, now) === "PAID";
    if (filter === "PAID" && !paid) return false;
    if (filter === "PENDING" && paid) return false;
    if (!needle) return true;
    return [bill.title, bill.merchantName ?? ""].some((text) => text.toLocaleLowerCase("id-ID").includes(needle));
  });
}
