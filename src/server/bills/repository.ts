import { and, asc, eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { getDb } from "@/db/client";
import {
  billAdjustments,
  billItems,
  bills,
  itemAssignments,
  participants,
} from "@/db/schema";
import type { BillRecord, PaymentStatus } from "@/lib/bill-view";

export interface NewBillGraph {
  bill: typeof bills.$inferInsert & { id: string };
  items: Array<typeof billItems.$inferInsert>;
  adjustments: Array<typeof billAdjustments.$inferInsert>;
  participants: Array<typeof participants.$inferInsert>;
  assignments: Array<typeof itemAssignments.$inferInsert>;
}

/** neon-http has no interactive transactions; db.batch runs all inserts in one transaction. */
export async function insertBillGraph(graph: NewBillGraph): Promise<void> {
  const db = getDb();
  const queries: [BatchItem<"pg">, ...BatchItem<"pg">[]] = [
    db.insert(bills).values(graph.bill),
    db.insert(billItems).values(graph.items),
    db.insert(participants).values(graph.participants),
  ];
  if (graph.adjustments.length > 0) {
    queries.push(db.insert(billAdjustments).values(graph.adjustments));
  }
  if (graph.assignments.length > 0) {
    queries.push(db.insert(itemAssignments).values(graph.assignments));
  }
  await db.batch(queries);
}

export type StoredBill = BillRecord & { hostSecretHash: string };

export async function findBillBySlug(slug: string): Promise<StoredBill | null> {
  const row = await getDb().query.bills.findFirst({
    where: eq(bills.slug, slug),
    with: {
      items: { orderBy: [asc(billItems.sortOrder)], with: { assignments: true } },
      adjustments: { orderBy: [asc(billAdjustments.type)] },
      participants: { orderBy: [asc(participants.sortOrder)] },
    },
  });
  if (!row) return null;

  return {
    id: row.id,
    slug: row.slug,
    hostSecretHash: row.hostSecretHash,
    title: row.title,
    merchantName: row.merchantName,
    receiptImageKey: row.receiptImageKey,
    paymentMethodLabel: row.paymentMethodLabel,
    paymentAccountNumber: row.paymentAccountNumber,
    paymentAccountName: row.paymentAccountName,
    qrisRawPayload: row.qrisRawPayload,
    qrisImageKey: row.qrisImageKey,
    receiptGrandTotal: row.receiptGrandTotal,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    items: row.items.map((item) => ({
      id: item.id,
      name: item.name,
      qty: item.qty,
      lineTotal: item.lineTotal,
    })),
    adjustments: row.adjustments.map((adj) => ({
      id: adj.id,
      type: adj.type,
      label: adj.label,
      amount: adj.amount,
      allocation: adj.allocation,
    })),
    participants: row.participants.map((p) => ({
      id: p.id,
      name: p.name,
      avatarColor: p.avatarColor,
      paymentStatus: p.paymentStatus,
      proofImageKey: p.proofImageKey,
      paidAt: p.paidAt,
    })),
    assignments: row.items.flatMap((item) =>
      item.assignments.map((a) => ({
        billItemId: a.billItemId,
        participantId: a.participantId,
        shareWeight: a.shareWeight,
      }))
    ),
  };
}

export interface BillAccess {
  id: string;
  hostSecretHash: string;
  expiresAt: Date;
}

export async function findBillAccess(slug: string): Promise<BillAccess | null> {
  const [row] = await getDb()
    .select({ id: bills.id, hostSecretHash: bills.hostSecretHash, expiresAt: bills.expiresAt })
    .from(bills)
    .where(eq(bills.slug, slug))
    .limit(1);
  return row ?? null;
}

export interface ParticipantPaymentState {
  id: string;
  paymentStatus: PaymentStatus;
  proofImageKey: string | null;
  paidAt: Date | null;
}

export async function findParticipant(
  billId: string,
  participantId: string
): Promise<ParticipantPaymentState | null> {
  const [row] = await getDb()
    .select({
      id: participants.id,
      paymentStatus: participants.paymentStatus,
      proofImageKey: participants.proofImageKey,
      paidAt: participants.paidAt,
    })
    .from(participants)
    .where(and(eq(participants.id, participantId), eq(participants.billId, billId)))
    .limit(1);
  return row ?? null;
}

export async function updateParticipantPayment(
  billId: string,
  participantId: string,
  patch: { paymentStatus: PaymentStatus; proofImageKey?: string | null; paidAt: Date | null }
): Promise<ParticipantPaymentState | null> {
  const [row] = await getDb()
    .update(participants)
    .set(patch)
    .where(and(eq(participants.id, participantId), eq(participants.billId, billId)))
    .returning({
      id: participants.id,
      paymentStatus: participants.paymentStatus,
      proofImageKey: participants.proofImageKey,
      paidAt: participants.paidAt,
    });
  return row ?? null;
}
