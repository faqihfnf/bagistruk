import type { ParsedReceipt } from "./sumopod-parser";
import { calculateSplit, type AllocationMethod } from "./split-calculator";

export const AVATAR_COLORS = [
  "#FDE047",
  "#86EFAC",
  "#93C5FD",
  "#FDA4AF",
  "#FDBA74",
  "#D8B4FE",
  "#5EEAD4",
] as const;

export interface DraftItem {
  id: string;
  name: string;
  qty: number;
  lineTotal: number;
  confidence: "HIGH" | "LOW";
}

export interface DraftAdjustment {
  id: string;
  type: "FEE" | "DISCOUNT";
  label: string;
  amount: number;
  allocation: AllocationMethod;
}

/** Same cap as the bill API, so the scan flow never builds a bill the server would refuse. */
export const MAX_PARTICIPANTS = 50;

/** Same qty range as the bill API. */
export const MIN_ITEM_QTY = 1;
export const MAX_ITEM_QTY = 999;

/**
 * The editor shows a unit price, but the draft stores the line total, because that is
 * what the receipt prints and what the split is computed from. The unit price is only
 * a view of it, rounded when the total does not divide evenly (Rp20.000 for 3).
 */
export function unitPriceOf(item: Pick<DraftItem, "qty" | "lineTotal">): number {
  return Math.round(item.lineTotal / item.qty);
}

/** Changing the qty keeps the unit price, so 2 × Rp8.000 becomes 3 × Rp8.000. */
export function withQty(
  item: Pick<DraftItem, "qty" | "lineTotal">,
  qty: number
): Pick<DraftItem, "qty" | "lineTotal"> {
  const next = Math.min(Math.max(Math.trunc(qty), MIN_ITEM_QTY), MAX_ITEM_QTY);
  return { qty: next, lineTotal: Math.round((item.lineTotal * next) / item.qty) };
}

/** Typing a unit price sets the line total to unit × qty. */
export function withUnitPrice(item: Pick<DraftItem, "qty">, unitPrice: number): Pick<DraftItem, "lineTotal"> {
  return { lineTotal: unitPrice * item.qty };
}

export interface DraftParticipant {
  id: string;
  name: string;
  avatarColor: string;
  /** The signed-in host who paid: their share is shown but never billed. At most one per draft. */
  isHost: boolean;
}

/** The account holder, added as the paying participant when a receipt is loaded. */
export interface DraftHost {
  id: string;
  name: string;
}

export function hostOf(draft: Pick<BillDraft, "participants">): DraftParticipant | null {
  return draft.participants.find((p) => p.isHost) ?? null;
}

export interface DraftPayment {
  methodLabel: string;
  accountNumber: string;
  accountName: string;
  qrisPayload: string | null;
  qrisImageKey: string | null;
}

export interface BillDraft {
  title: string;
  merchantName: string;
  receiptGrandTotal: number;
  receiptImageKey: string | null;
  items: DraftItem[];
  adjustments: DraftAdjustment[];
  participants: DraftParticipant[];
  /** itemId → participantIds sharing that item. */
  assignments: Record<string, string[]>;
  payment: DraftPayment;
}

export const emptyDraft = (): BillDraft => ({
  title: "",
  merchantName: "",
  receiptGrandTotal: 0,
  receiptImageKey: null,
  items: [],
  adjustments: [],
  participants: [],
  assignments: {},
  payment: { methodLabel: "", accountNumber: "", accountName: "", qrisPayload: null, qrisImageKey: null },
});

/** Works in insecure contexts too (phones testing over LAN http), unlike crypto.randomUUID. */
export function createDraftId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

const blankItem = (): DraftItem => ({
  id: createDraftId(),
  name: "",
  qty: 1,
  lineTotal: 0,
  confidence: "HIGH",
});

export function draftFromParsedReceipt(
  receipt: ParsedReceipt,
  base: Pick<BillDraft, "title" | "receiptImageKey">
): BillDraft {
  const toAllocation = (value: "proportional" | "equal"): AllocationMethod =>
    value === "equal" ? "EQUAL" : "PROPORTIONAL";

  return {
    ...emptyDraft(),
    title: base.title,
    receiptImageKey: base.receiptImageKey,
    merchantName: receipt.merchant_name,
    receiptGrandTotal: receipt.receipt_grand_total,
    items: receipt.items.map((item) => ({
      id: createDraftId(),
      name: item.name,
      qty: item.qty,
      lineTotal: item.line_total > 0 ? item.line_total : item.unit_price * item.qty,
      confidence: item.confidence === "low" ? "LOW" : "HIGH",
    })),
    adjustments: [
      ...receipt.fees.map((fee) => ({
        id: createDraftId(),
        type: "FEE" as const,
        label: fee.label,
        amount: fee.amount,
        allocation: toAllocation(fee.allocation),
      })),
      ...receipt.discounts.map((discount) => ({
        id: createDraftId(),
        type: "DISCOUNT" as const,
        label: discount.label,
        amount: discount.amount,
        allocation: toAllocation(discount.allocation),
      })),
    ],
  };
}

export type DraftAction =
  | { type: "replace"; draft: BillDraft }
  | { type: "loadScan"; receipt: ParsedReceipt | null; receiptImageKey: string | null; host: DraftHost | null }
  | { type: "setField"; field: "title" | "merchantName"; value: string }
  | { type: "setReceiptGrandTotal"; value: number }
  | { type: "setReceiptImageKey"; key: string | null }
  | { type: "addItem" }
  | { type: "updateItem"; id: string; patch: Partial<Omit<DraftItem, "id">> }
  | { type: "removeItem"; id: string }
  | { type: "addAdjustment"; adjustmentType: DraftAdjustment["type"] }
  | { type: "updateAdjustment"; id: string; patch: Partial<Omit<DraftAdjustment, "id" | "type">> }
  | { type: "removeAdjustment"; id: string }
  | { type: "addParticipant"; id: string; name: string; isHost?: boolean }
  | { type: "removeParticipant"; id: string }
  | { type: "toggleAssignment"; itemId: string; participantId: string }
  | { type: "setItemAssignees"; itemId: string; participantIds: string[] }
  | { type: "shareAllItemsEqually" }
  | { type: "setPayment"; patch: Partial<DraftPayment> };

export function draftReducer(draft: BillDraft, action: DraftAction): BillDraft {
  switch (action.type) {
    case "replace":
      return action.draft;
    case "loadScan": {
      const base = { title: draft.title, receiptImageKey: action.receiptImageKey };
      const loaded = action.receipt
        ? draftFromParsedReceipt(action.receipt, base)
        : { ...emptyDraft(), ...base, items: [blankItem()] };
      if (!action.host) return loaded;
      return draftReducer(loaded, { type: "addParticipant", ...action.host, isHost: true });
    }
    case "setField":
      return { ...draft, [action.field]: action.value };
    case "setReceiptGrandTotal":
      return { ...draft, receiptGrandTotal: action.value };
    case "setReceiptImageKey":
      return { ...draft, receiptImageKey: action.key };
    case "addItem":
      return { ...draft, items: [...draft.items, blankItem()] };
    case "updateItem":
      return {
        ...draft,
        items: draft.items.map((item) =>
          item.id === action.id ? { ...item, ...action.patch } : item
        ),
      };
    case "removeItem": {
      const assignments = { ...draft.assignments };
      delete assignments[action.id];
      return { ...draft, items: draft.items.filter((item) => item.id !== action.id), assignments };
    }
    case "addAdjustment":
      return {
        ...draft,
        adjustments: [
          ...draft.adjustments,
          {
            id: createDraftId(),
            type: action.adjustmentType,
            label: "",
            amount: 0,
            allocation: "PROPORTIONAL",
          },
        ],
      };
    case "updateAdjustment":
      return {
        ...draft,
        adjustments: draft.adjustments.map((adj) =>
          adj.id === action.id ? { ...adj, ...action.patch } : adj
        ),
      };
    case "removeAdjustment":
      return { ...draft, adjustments: draft.adjustments.filter((adj) => adj.id !== action.id) };
    case "addParticipant": {
      const name = action.name.trim();
      if (!name) return draft;
      const avatarColor = AVATAR_COLORS[draft.participants.length % AVATAR_COLORS.length];
      const person = { id: action.id, name, avatarColor, isHost: action.isHost === true };
      if (!person.isHost) return { ...draft, participants: [...draft.participants, person] };
      // The payer leads the list; anyone marked before loses the mark, so there is only one.
      const others = draft.participants.map((p) => (p.isHost ? { ...p, isHost: false } : p));
      return { ...draft, participants: [person, ...others] };
    }
    case "removeParticipant": {
      const assignments: Record<string, string[]> = {};
      for (const [itemId, ids] of Object.entries(draft.assignments)) {
        assignments[itemId] = ids.filter((id) => id !== action.id);
      }
      return {
        ...draft,
        participants: draft.participants.filter((p) => p.id !== action.id),
        assignments,
      };
    }
    case "toggleAssignment": {
      const current = draft.assignments[action.itemId] ?? [];
      const next = current.includes(action.participantId)
        ? current.filter((id) => id !== action.participantId)
        : [...current, action.participantId];
      return { ...draft, assignments: { ...draft.assignments, [action.itemId]: next } };
    }
    case "setItemAssignees": {
      const wanted = new Set(action.participantIds);
      const next = draft.participants.filter((p) => wanted.has(p.id)).map((p) => p.id);
      return { ...draft, assignments: { ...draft.assignments, [action.itemId]: next } };
    }
    case "shareAllItemsEqually": {
      const everyone = draft.participants.map((p) => p.id);
      const assignments: Record<string, string[]> = {};
      for (const item of draft.items) assignments[item.id] = [...everyone];
      return { ...draft, assignments };
    }
    case "setPayment":
      return { ...draft, payment: { ...draft.payment, ...action.patch } };
  }
}

export function summarizeDraft(draft: BillDraft) {
  return calculateSplit(
    draft.items.map((item) => ({ id: item.id, name: item.name, lineTotal: item.lineTotal })),
    draft.adjustments,
    draft.participants.map((p) => ({ id: p.id, name: p.name })),
    Object.entries(draft.assignments).flatMap(([billItemId, ids]) =>
      ids.map((participantId) => ({ billItemId, participantId }))
    )
  );
}

export function reviewProblems(draft: BillDraft): string[] {
  const problems: string[] = [];
  if (draft.items.length === 0) problems.push("Tambahkan minimal satu menu.");
  if (draft.items.some((item) => item.name.trim() === "")) problems.push("Ada menu yang belum diberi nama.");
  if (draft.adjustments.some((adj) => adj.label.trim() === "")) {
    problems.push("Ada biaya atau diskon yang belum diberi nama.");
  }
  return problems;
}

export function toCreateBillPayload(draft: BillDraft) {
  const participantIds = new Set(draft.participants.map((p) => p.id));
  return {
    title: draft.title.trim() || draft.merchantName.trim(),
    merchantName: draft.merchantName.trim() || null,
    receiptImageKey: draft.receiptImageKey,
    receiptGrandTotal: draft.receiptGrandTotal,
    items: draft.items.map((item) => ({
      clientId: item.id,
      name: item.name.trim(),
      qty: item.qty,
      lineTotal: item.lineTotal,
      confidence: item.confidence,
    })),
    adjustments: draft.adjustments
      .filter((adj) => adj.amount > 0)
      .map((adj) => ({
        type: adj.type,
        label: adj.label.trim(),
        amount: adj.amount,
        allocation: adj.allocation,
      })),
    participants: draft.participants.map((p) => ({
      clientId: p.id,
      name: p.name,
      avatarColor: p.avatarColor,
      isHost: p.isHost,
    })),
    assignments: draft.items.flatMap((item) =>
      (draft.assignments[item.id] ?? [])
        .filter((id) => participantIds.has(id))
        .map((participantClientId) => ({ itemClientId: item.id, participantClientId }))
    ),
    payment: {
      methodLabel: draft.payment.methodLabel.trim(),
      accountNumber: draft.payment.accountNumber.trim(),
      accountName: draft.payment.accountName.trim(),
      qrisPayload: draft.payment.qrisPayload,
      qrisImageKey: draft.payment.qrisImageKey,
    },
  };
}

export function unassignedItems(draft: BillDraft): DraftItem[] {
  const participantIds = new Set(draft.participants.map((p) => p.id));
  return draft.items.filter(
    (item) => !(draft.assignments[item.id] ?? []).some((id) => participantIds.has(id))
  );
}

export function publishProblems(draft: BillDraft): string[] {
  const problems = reviewProblems(draft);
  if (draft.participants.length === 0) problems.push("Tambahkan minimal satu peserta.");
  else if (draft.participants.every((p) => p.isHost)) problems.push("Tambahkan minimal satu teman selain kamu.");

  const unassigned = unassignedItems(draft);
  if (unassigned.length > 0) {
    problems.push(`${unassigned.length} menu belum dipilih siapa pun.`);
  }

  const { methodLabel, accountNumber, accountName, qrisPayload, qrisImageKey } = draft.payment;
  const hasAccount = Boolean(methodLabel.trim() && accountNumber.trim() && accountName.trim());
  const hasPartialAccount = Boolean(methodLabel.trim() || accountNumber.trim() || accountName.trim());
  const hasQris = Boolean(qrisPayload || qrisImageKey);
  if (!hasAccount && !hasQris) {
    problems.push("Isi bank/e-wallet, nomor rekening, dan atas nama, atau unggah QRIS.");
  } else if (hasPartialAccount && !hasAccount) {
    problems.push("Lengkapi data rekening (bank, nomor, dan atas nama) atau kosongkan semuanya.");
  }
  return problems;
}
