import {
  allocateLargestRemainder,
  calculateSplit,
  type AllocationMethod,
} from "./split-calculator";

export type PaymentStatus = "UNPAID" | "PENDING" | "PAID";
export type AdjustmentType = "FEE" | "DISCOUNT";

/** A stored bill with its children, as loaded by the repository. */
export interface BillRecord {
  id: string;
  slug: string;
  title: string;
  merchantName: string | null;
  receiptImageKey: string | null;
  paymentMethodLabel: string | null;
  paymentAccountNumber: string | null;
  paymentAccountName: string | null;
  qrisRawPayload: string | null;
  qrisImageKey: string | null;
  receiptGrandTotal: number;
  createdAt: Date;
  expiresAt: Date;
  items: Array<{ id: string; name: string; qty: number; lineTotal: number }>;
  adjustments: Array<{
    id: string;
    type: AdjustmentType;
    label: string;
    amount: number;
    allocation: AllocationMethod;
  }>;
  participants: Array<{
    id: string;
    name: string;
    avatarColor: string;
    isHost: boolean;
    paymentStatus: PaymentStatus;
    proofImageKey: string | null;
    paidAt: Date | null;
  }>;
  assignments: Array<{ billItemId: string; participantId: string; shareWeight: number }>;
}

export interface ParticipantLineView {
  itemId: string;
  name: string;
  sharedBy: number;
  amount: number;
}

export interface ParticipantView {
  id: string;
  name: string;
  avatarColor: string;
  /** The host's own share: shown for completeness, never billed or counted in progress. */
  isHost: boolean;
  status: PaymentStatus;
  paidAt: string | null;
  hasProof: boolean;
  itemSubtotal: number;
  feeShare: number;
  discountShare: number;
  finalTotal: number;
  lines: ParticipantLineView[];
}

export interface BillView {
  slug: string;
  title: string;
  merchantName: string | null;
  createdAt: string;
  expiresAt: string;
  isExpired: boolean;
  receiptGrandTotal: number;
  totals: { items: number; fees: number; discounts: number; computed: number };
  adjustments: BillRecord["adjustments"];
  payment: {
    methodLabel: string | null;
    accountNumber: string | null;
    accountName: string | null;
    qrisPayload: string | null;
    hasQrisImage: boolean;
  };
  participants: ParticipantView[];
  progress: BillProgress;
}

/** Friends who owe the host; the host's own share is left out. */
export interface BillProgress {
  totalCount: number;
  paidCount: number;
  pendingCount: number;
  collected: number;
  outstanding: number;
}

/** Shared by the server view and the Host page, which recomputes it after each status change. */
export function computeProgress(
  participants: ReadonlyArray<Pick<ParticipantView, "isHost" | "status" | "finalTotal">>
): BillProgress {
  let collected = 0;
  let outstanding = 0;
  let paidCount = 0;
  let pendingCount = 0;
  const friends = participants.filter((p) => !p.isHost);
  for (const p of friends) {
    if (p.status === "PAID") {
      paidCount += 1;
      collected += p.finalTotal;
    } else {
      outstanding += p.finalTotal;
      if (p.status === "PENDING") pendingCount += 1;
    }
  }
  return { totalCount: friends.length, paidCount, pendingCount, collected, outstanding };
}

/**
 * Per-line amounts are integers that add up exactly to the participant's item subtotal, so a
 * friend summing their own lines never finds a stray Rp1.
 */
function integerLines(
  lines: Array<{ billItemId: string; name: string; sharedBy: number; exactShare: number }>,
  itemSubtotal: number
): ParticipantLineView[] {
  const weights: Record<string, number> = {};
  for (const line of lines) weights[line.billItemId] = line.exactShare;
  const amounts = allocateLargestRemainder(
    itemSubtotal,
    weights,
    lines.map((line) => line.billItemId)
  );
  return lines.map((line) => ({
    itemId: line.billItemId,
    name: line.name,
    sharedBy: line.sharedBy,
    amount: amounts[line.billItemId],
  }));
}

export function buildBillView(record: BillRecord, now: Date = new Date()): BillView {
  const split = calculateSplit(
    record.items.map((item) => ({ id: item.id, name: item.name, lineTotal: item.lineTotal })),
    record.adjustments,
    record.participants.map((p) => ({ id: p.id, name: p.name })),
    record.assignments
  );

  const participants: ParticipantView[] = record.participants.map((p, index) => {
    const result = split.participants[index];
    return {
      id: p.id,
      name: p.name,
      avatarColor: p.avatarColor,
      isHost: p.isHost,
      status: p.paymentStatus,
      paidAt: p.paidAt ? p.paidAt.toISOString() : null,
      hasProof: p.proofImageKey !== null,
      itemSubtotal: result.itemSubtotal,
      feeShare: result.feeShare,
      discountShare: result.discountShare,
      finalTotal: result.finalTotal,
      lines: integerLines(result.lines, result.itemSubtotal),
    };
  });

  return {
    slug: record.slug,
    title: record.title,
    merchantName: record.merchantName,
    createdAt: record.createdAt.toISOString(),
    expiresAt: record.expiresAt.toISOString(),
    isExpired: record.expiresAt.getTime() <= now.getTime(),
    receiptGrandTotal: record.receiptGrandTotal,
    totals: {
      items: split.itemsTotal,
      fees: split.feesTotal,
      discounts: split.discountsTotal,
      computed: split.computedGrandTotal,
    },
    adjustments: record.adjustments,
    payment: {
      methodLabel: record.paymentMethodLabel,
      accountNumber: record.paymentAccountNumber,
      accountName: record.paymentAccountName,
      qrisPayload: record.qrisRawPayload,
      hasQrisImage: record.qrisImageKey !== null,
    },
    participants,
    progress: computeProgress(participants),
  };
}
