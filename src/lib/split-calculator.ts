/**
 * Kalkulator Split Bill Deterministik (Integer Rupiah + Largest Remainder Method)
 *
 * Menjamin dua konsistensi sekaligus:
 * 1. Untuk tiap peserta: itemSubtotal + feeShare - discountShare === finalTotal
 * 2. Untuk seluruh peserta (saat semua item ter-assign):
 *    sum(finalTotal) === computedGrandTotal tanpa selisih 1 Rupiah pun.
 */

export type AllocationMethod = "PROPORTIONAL" | "EQUAL";

export interface BillItemInput {
  id: string;
  name: string;
  lineTotal: number; // Integer Rupiah
}

export interface BillAdjustmentInput {
  id: string;
  type: "FEE" | "DISCOUNT";
  label: string;
  amount: number; // Integer Rupiah positif
  allocation: AllocationMethod;
}

export interface ParticipantInput {
  id: string;
  name: string;
}

export interface ItemAssignmentInput {
  billItemId: string;
  participantId: string;
  shareWeight?: number; // Default 1
}

export interface ParticipantLineBreakdown {
  billItemId: string;
  name: string;
  sharedBy: number;
  exactShare: number;
}

export interface ParticipantSplitResult {
  participantId: string;
  name: string;
  itemSubtotal: number;
  feeShare: number;
  discountShare: number;
  finalTotal: number;
  lines: ParticipantLineBreakdown[];
}

export interface SplitSummaryResult {
  itemsTotal: number;
  assignedItemsTotal: number;
  unassignedItemsTotal: number;
  unassignedItemIds: string[];
  feesTotal: number;
  discountsTotal: number;
  computedGrandTotal: number;
  participantsTotalSum: number;
  participants: ParticipantSplitResult[];
}

export function allocateLargestRemainder(
  totalAmount: number,
  weights: Record<string, number>,
  orderedKeys: string[]
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const key of orderedKeys) result[key] = 0;

  const safeTotal = Math.round(totalAmount);
  if (safeTotal === 0 || orderedKeys.length === 0) return result;

  const totalWeight = orderedKeys.reduce((sum, key) => sum + Math.max(0, weights[key] || 0), 0);
  if (totalWeight <= 0) return result;

  const entries = orderedKeys.map((key, index) => {
    const weight = Math.max(0, weights[key] || 0);
    const exact = (safeTotal * weight) / totalWeight;
    const floored = Math.floor(exact);
    return { key, index, floored, remainder: exact - floored };
  });

  let remaining = safeTotal - entries.reduce((sum, e) => sum + e.floored, 0);

  // Tie-break deterministik menggunakan urutan index awal peserta
  const sortedByRemainder = [...entries].sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder - a.remainder;
    return a.index - b.index;
  });

  for (let i = 0; i < sortedByRemainder.length && remaining > 0; i++) {
    sortedByRemainder[i].floored += 1;
    remaining -= 1;
  }

  for (const entry of entries) {
    result[entry.key] = entry.floored;
  }
  return result;
}

/**
 * Nobody can receive more discount than their own subtotal + fees (e.g. a large EQUAL voucher
 * against a cheap order). The excess moves to participants who still have room, weighted by
 * that room, so every card stays exact and the group total still matches the bill. If the
 * discount exceeds the whole assigned bill, the leftover is dropped and everyone pays 0.
 */
function capDiscountsToCapacity(
  participantIds: string[],
  subtotals: Record<string, number>,
  fees: Record<string, number>,
  discounts: Record<string, number>
): void {
  for (let pass = 0; pass < 10; pass++) {
    let overflow = 0;
    const room: Record<string, number> = {};
    for (const pid of participantIds) {
      const capacity = subtotals[pid] + fees[pid];
      if (discounts[pid] > capacity) {
        overflow += discounts[pid] - capacity;
        discounts[pid] = capacity;
      }
      room[pid] = capacity - discounts[pid];
    }

    const totalRoom = participantIds.reduce((sum, pid) => sum + room[pid], 0);
    if (overflow === 0 || totalRoom === 0) return;

    const extra = allocateLargestRemainder(Math.min(overflow, totalRoom), room, participantIds);
    for (const pid of participantIds) discounts[pid] += extra[pid];
  }
}

export function calculateSplit(
  items: BillItemInput[],
  adjustments: BillAdjustmentInput[],
  participants: ParticipantInput[],
  assignments: ItemAssignmentInput[]
): SplitSummaryResult {
  const participantIds = participants.map((p) => p.id);
  const participantSet = new Set(participantIds);

  const rawSubtotalWeights: Record<string, number> = {};
  const linesByParticipant: Record<string, ParticipantLineBreakdown[]> = {};
  for (const pid of participantIds) {
    rawSubtotalWeights[pid] = 0;
    linesByParticipant[pid] = [];
  }

  let itemsTotal = 0;
  let assignedItemsTotal = 0;
  const unassignedItemIds: string[] = [];

  for (const item of items) {
    const lineTotal = Math.round(item.lineTotal);
    itemsTotal += lineTotal;

    const validAssignments = assignments.filter(
      (a) => a.billItemId === item.id && participantSet.has(a.participantId)
    );

    if (validAssignments.length === 0) {
      unassignedItemIds.push(item.id);
      continue;
    }

    assignedItemsTotal += lineTotal;
    const totalWeight = validAssignments.reduce(
      (sum, a) => sum + Math.max(1, a.shareWeight ?? 1),
      0
    );

    for (const assign of validAssignments) {
      const weight = Math.max(1, assign.shareWeight ?? 1);
      const exactShare = (lineTotal * weight) / totalWeight;
      rawSubtotalWeights[assign.participantId] += exactShare;
      linesByParticipant[assign.participantId].push({
        billItemId: item.id,
        name: item.name,
        sharedBy: validAssignments.length,
        exactShare,
      });
    }
  }

  const reconciledSubtotals = allocateLargestRemainder(
    assignedItemsTotal,
    rawSubtotalWeights,
    participantIds
  );

  // Peserta aktif (memiliki minimal 1 item) untuk alokasi EQUAL
  const equalWeights: Record<string, number> = {};
  const hasAnyActive = participantIds.some((pid) => rawSubtotalWeights[pid] > 0);
  for (const pid of participantIds) {
    equalWeights[pid] = hasAnyActive ? (rawSubtotalWeights[pid] > 0 ? 1 : 0) : 1;
  }

  const feeTotalsByParticipant: Record<string, number> = {};
  const discountTotalsByParticipant: Record<string, number> = {};
  for (const pid of participantIds) {
    feeTotalsByParticipant[pid] = 0;
    discountTotalsByParticipant[pid] = 0;
  }

  let feesTotal = 0;
  let discountsTotal = 0;

  for (const adj of adjustments) {
    const amount = Math.max(0, Math.round(adj.amount));
    const weights =
      adj.allocation === "EQUAL" || !hasAnyActive ? equalWeights : rawSubtotalWeights;
    const allocated = allocateLargestRemainder(amount, weights, participantIds);

    if (adj.type === "FEE") {
      feesTotal += amount;
      for (const pid of participantIds) feeTotalsByParticipant[pid] += allocated[pid];
    } else {
      discountsTotal += amount;
      for (const pid of participantIds) discountTotalsByParticipant[pid] += allocated[pid];
    }
  }

  capDiscountsToCapacity(
    participantIds,
    reconciledSubtotals,
    feeTotalsByParticipant,
    discountTotalsByParticipant
  );

  const participantResults: ParticipantSplitResult[] = participants.map((p) => {
    const itemSubtotal = reconciledSubtotals[p.id];
    const feeShare = feeTotalsByParticipant[p.id];
    const discountShare = discountTotalsByParticipant[p.id];
    const finalTotal = Math.max(0, itemSubtotal + feeShare - discountShare);

    return {
      participantId: p.id,
      name: p.name,
      itemSubtotal,
      feeShare,
      discountShare,
      finalTotal,
      lines: linesByParticipant[p.id],
    };
  });

  const computedGrandTotal = itemsTotal + feesTotal - discountsTotal;
  const participantsTotalSum = participantResults.reduce((sum, p) => sum + p.finalTotal, 0);

  return {
    itemsTotal,
    assignedItemsTotal,
    unassignedItemsTotal: itemsTotal - assignedItemsTotal,
    unassignedItemIds,
    feesTotal,
    discountsTotal,
    computedGrandTotal,
    participantsTotalSum,
    participants: participantResults,
  };
}
