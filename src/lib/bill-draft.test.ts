import { describe, expect, it } from "vitest";
import { createBillSchema } from "@/server/bills/schemas";
import {
  AVATAR_COLORS,
  draftFromParsedReceipt,
  draftReducer,
  emptyDraft,
  hostOf,
  publishProblems,
  reviewProblems,
  summarizeDraft,
  toCreateBillPayload,
  unitPriceOf,
  withQty,
  withUnitPrice,
  type BillDraft,
  type DraftAction,
} from "./bill-draft";
import { ParsedReceiptSchema } from "./sumopod-parser";

const gofood = ParsedReceiptSchema.parse({
  merchant_name: "Ayam Bakar Mas Mono (GoFood)",
  source_type: "food_delivery_screenshot",
  items: [
    { name: "Paket Ayam Bakar", qty: 1, unit_price: 42000, line_total: 42000 },
    { name: "Es Teh Jumbo", qty: 2, unit_price: 8000, line_total: 0, confidence: "low" },
  ],
  fees: [{ label: "Ongkir", amount: 14000, allocation: "equal" }],
  discounts: [{ label: "Voucher", amount: 20000 }],
  receipt_grand_total: 52000,
});

const apply = (draft: BillDraft, ...actions: DraftAction[]) => actions.reduce(draftReducer, draft);

describe("draftFromParsedReceipt", () => {
  it("maps AI output into editable rows with integer totals", () => {
    const draft = draftFromParsedReceipt(gofood, { title: "", receiptImageKey: null });

    expect(draft.merchantName).toBe("Ayam Bakar Mas Mono (GoFood)");
    expect(draft.items.map((item) => [item.name, item.lineTotal, item.confidence])).toEqual([
      ["Paket Ayam Bakar", 42000, "HIGH"],
      ["Es Teh Jumbo", 16000, "LOW"],
    ]);
    expect(draft.adjustments.map((adj) => [adj.type, adj.allocation])).toEqual([
      ["FEE", "EQUAL"],
      ["DISCOUNT", "PROPORTIONAL"],
    ]);
    expect(summarizeDraft(draft).computedGrandTotal).toBe(52000);
  });
});

describe("draftReducer", () => {
  it("loads a scan while keeping the title typed during scanning", () => {
    const typed = draftReducer(emptyDraft(), { type: "setField", field: "title", value: "Ultah Rina" });
    const scanned = draftReducer(typed, { type: "loadScan", receipt: gofood, receiptImageKey: "k", host: null });
    const manual = draftReducer(typed, { type: "loadScan", receipt: null, receiptImageKey: null, host: null });

    expect(scanned.title).toBe("Ultah Rina");
    expect(scanned.receiptImageKey).toBe("k");
    expect(scanned.items).toHaveLength(2);
    expect(manual.title).toBe("Ultah Rina");
    expect(manual.items).toHaveLength(1);
  });

  it("cleans up assignments when a participant or item is removed", () => {
    const base = draftFromParsedReceipt(gofood, { title: "Makan", receiptImageKey: null });
    const [ayam, esTeh] = base.items;
    const draft = apply(
      base,
      { type: "addParticipant", id: "rina", name: "  Rina " },
      { type: "addParticipant", id: "dimas", name: "Dimas" },
      { type: "toggleAssignment", itemId: ayam.id, participantId: "rina" },
      { type: "toggleAssignment", itemId: esTeh.id, participantId: "rina" },
      { type: "toggleAssignment", itemId: esTeh.id, participantId: "dimas" },
      { type: "removeParticipant", id: "rina" },
      { type: "removeItem", id: ayam.id }
    );

    expect(draft.participants).toEqual([{ id: "dimas", name: "Dimas", avatarColor: AVATAR_COLORS[1], isHost: false }]);
    expect(draft.assignments).toEqual({ [esTeh.id]: ["dimas"] });
  });

  it("ignores blank names and can share every item with everyone", () => {
    const base = draftFromParsedReceipt(gofood, { title: "", receiptImageKey: null });
    const draft = apply(
      base,
      { type: "addParticipant", id: "x", name: "   " },
      { type: "addParticipant", id: "a", name: "A" },
      { type: "addParticipant", id: "b", name: "B" },
      { type: "shareAllItemsEqually" }
    );

    expect(draft.participants).toHaveLength(2);
    expect(Object.values(draft.assignments)).toEqual([["a", "b"], ["a", "b"]]);
    expect(summarizeDraft(draft).participantsTotalSum).toBe(52000);
  });
});

describe("unit price helpers", () => {
  it("shows a rounded unit price when the total does not divide evenly", () => {
    expect(unitPriceOf({ qty: 2, lineTotal: 16000 })).toBe(8000);
    expect(unitPriceOf({ qty: 3, lineTotal: 20000 })).toBe(6667);
  });

  it("keeps the unit price when the qty changes", () => {
    expect(withQty({ qty: 2, lineTotal: 16000 }, 3)).toEqual({ qty: 3, lineTotal: 24000 });
    expect(withQty({ qty: 3, lineTotal: 20000 }, 6)).toEqual({ qty: 6, lineTotal: 40000 });
    expect(withQty({ qty: 3, lineTotal: 20000 }, 1)).toEqual({ qty: 1, lineTotal: 6667 });
  });

  it("clamps the qty to the range the server accepts", () => {
    expect(withQty({ qty: 1, lineTotal: 5000 }, 0)).toEqual({ qty: 1, lineTotal: 5000 });
    expect(withQty({ qty: 1, lineTotal: 5000 }, 5000).qty).toBe(999);
  });

  it("sets the line total from a typed unit price", () => {
    expect(withUnitPrice({ qty: 3 }, 8000)).toEqual({ lineTotal: 24000 });
    expect(withUnitPrice({ qty: 3 }, 0)).toEqual({ lineTotal: 0 });
  });
});

describe("setItemAssignees", () => {
  it("replaces an item's people in participant order and drops unknown ids", () => {
    const base = draftFromParsedReceipt(gofood, { title: "", receiptImageKey: null });
    const [ayam] = base.items;
    const draft = apply(
      base,
      { type: "addParticipant", id: "a", name: "A" },
      { type: "addParticipant", id: "b", name: "B" },
      { type: "toggleAssignment", itemId: ayam.id, participantId: "a" },
      { type: "setItemAssignees", itemId: ayam.id, participantIds: ["b", "ghost", "a"] }
    );

    expect(draft.assignments[ayam.id]).toEqual(["a", "b"]);
    expect(apply(draft, { type: "setItemAssignees", itemId: ayam.id, participantIds: [] }).assignments[ayam.id]).toEqual([]);
  });
});

describe("the paying host", () => {
  const host = { id: "me", name: "Faqih" };

  it("adds the account holder first, as the payer, when a receipt loads", () => {
    const draft = draftReducer(emptyDraft(), { type: "loadScan", receipt: gofood, receiptImageKey: null, host });
    expect(draft.participants).toEqual([{ id: "me", name: "Faqih", avatarColor: AVATAR_COLORS[0], isHost: true }]);
    expect(hostOf(draft)?.id).toBe("me");
  });

  it("keeps a single payer when someone else is marked as me", () => {
    const draft = apply(
      draftReducer(emptyDraft(), { type: "loadScan", receipt: gofood, receiptImageKey: null, host }),
      { type: "addParticipant", id: "rina", name: "Rina" },
      { type: "addParticipant", id: "fq", name: "Faqih N", isHost: true }
    );
    expect(draft.participants.map((p) => [p.id, p.isHost])).toEqual([
      ["fq", true],
      ["me", false],
      ["rina", false],
    ]);
  });

  it("needs at least one friend besides the payer, and sends the flag to the API", () => {
    const base = draftReducer(emptyDraft(), { type: "loadScan", receipt: gofood, receiptImageKey: null, host });
    expect(publishProblems(base)).toContain("Tambahkan minimal satu teman selain kamu.");

    const withFriend = apply(base, { type: "addParticipant", id: "rina", name: "Rina" });
    expect(publishProblems(withFriend)).not.toContain("Tambahkan minimal satu teman selain kamu.");
    expect(toCreateBillPayload(withFriend).participants.map((p) => p.isHost)).toEqual([true, false]);
  });
});

describe("reviewProblems", () => {
  it("blocks continuing with no items or unnamed rows", () => {
    expect(reviewProblems(emptyDraft())).toEqual(["Tambahkan minimal satu menu."]);
    const unnamed = apply(emptyDraft(), { type: "addItem" }, { type: "addAdjustment", adjustmentType: "FEE" });
    expect(reviewProblems(unnamed)).toEqual([
      "Ada menu yang belum diberi nama.",
      "Ada biaya atau diskon yang belum diberi nama.",
    ]);
  });
});

describe("publishProblems", () => {
  it("lists everything that blocks publishing the link", () => {
    const base = draftFromParsedReceipt(gofood, { title: "", receiptImageKey: null });
    expect(publishProblems(base)).toEqual([
      "Tambahkan minimal satu peserta.",
      "2 menu belum dipilih siapa pun.",
      "Isi bank/e-wallet, nomor rekening, dan atas nama, atau unggah QRIS.",
    ]);

    const partial = apply(
      base,
      { type: "addParticipant", id: "a", name: "Rina" },
      { type: "shareAllItemsEqually" },
      { type: "setPayment", patch: { methodLabel: "BCA", qrisImageKey: "qris/x.png" } }
    );
    expect(publishProblems(partial)).toEqual([
      "Lengkapi data rekening (bank, nomor, dan atas nama) atau kosongkan semuanya.",
    ]);

    const qrisOnly = apply(partial, { type: "setPayment", patch: { methodLabel: "" } });
    expect(publishProblems(qrisOnly)).toEqual([]);
  });
});

describe("toCreateBillPayload", () => {
  it("produces a payload the server schema accepts", () => {
    const base = draftFromParsedReceipt(gofood, { title: "", receiptImageKey: null });
    const draft = apply(
      base,
      { type: "addParticipant", id: "a", name: "Rina" },
      { type: "shareAllItemsEqually" },
      { type: "addAdjustment", adjustmentType: "FEE" },
      { type: "setPayment", patch: { methodLabel: "BCA", accountNumber: "5410982311", accountName: "Rina" } }
    );

    const payload = toCreateBillPayload(draft);
    const parsed = createBillSchema.safeParse(payload);

    expect(parsed.success).toBe(true);
    expect(payload.title).toBe("Ayam Bakar Mas Mono (GoFood)");
    expect(payload.adjustments).toHaveLength(2);
  });
});
