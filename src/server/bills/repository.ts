import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { getDb } from "@/db/client";
import {
  billAdjustments,
  billItems,
  bills,
  itemAssignments,
  participants,
  user,
} from "@/db/schema";
import type { BillRecord, PaymentStatus } from "@/lib/bill-view";
import type { ReminderTone } from "@/lib/wa-reminder";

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
      isHost: p.isHost,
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
  /** Owning account, or null for bills made before login existed. */
  userId: string | null;
  /** The owner's preferred WhatsApp reminder tone, null without an owner. */
  ownerTone: ReminderTone | null;
}

export async function findBillAccess(slug: string): Promise<BillAccess | null> {
  const [row] = await getDb()
    .select({
      id: bills.id,
      hostSecretHash: bills.hostSecretHash,
      expiresAt: bills.expiresAt,
      userId: bills.userId,
      ownerTone: user.reminderTone,
    })
    .from(bills)
    .leftJoin(user, eq(user.id, bills.userId))
    .where(eq(bills.slug, slug))
    .limit(1);
  return row ?? null;
}

export interface ParticipantPaymentState {
  id: string;
  isHost: boolean;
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
      isHost: participants.isHost,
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
      isHost: participants.isHost,
      paymentStatus: participants.paymentStatus,
      proofImageKey: participants.proofImageKey,
      paidAt: participants.paidAt,
    });
  return row ?? null;
}

export interface BillSummaryRow {
  slug: string;
  title: string;
  merchantName: string | null;
  computedTotal: number;
  createdAt: Date;
  expiresAt: Date;
  participantCount: number;
  paidCount: number;
  pendingCount: number;
  unpaidAmount: number;
}

/** One row per bill of `userId`, newest first, with payment progress aggregated in SQL. */
export async function listBillSummaries(userId: string, limit: number): Promise<BillSummaryRow[]> {
  return getDb()
    .select({
      slug: bills.slug,
      title: bills.title,
      merchantName: bills.merchantName,
      computedTotal: bills.computedTotal,
      createdAt: bills.createdAt,
      expiresAt: bills.expiresAt,
      // The host's own share is never owed, so every count below covers friends only.
      participantCount: sql<number>`(count(${participants.id}) filter (where not ${participants.isHost}))::int`,
      paidCount: sql<number>`(count(${participants.id}) filter (where not ${participants.isHost} and ${participants.paymentStatus} = 'PAID'))::int`,
      pendingCount: sql<number>`(count(${participants.id}) filter (where not ${participants.isHost} and ${participants.paymentStatus} = 'PENDING'))::int`,
      unpaidAmount: sql<number>`coalesce(sum(${participants.calculatedTotal}) filter (where not ${participants.isHost} and ${participants.paymentStatus} <> 'PAID'), 0)::int`,
    })
    .from(bills)
    .leftJoin(participants, eq(participants.billId, bills.id))
    .where(eq(bills.userId, userId))
    .groupBy(bills.id)
    .orderBy(desc(bills.createdAt))
    .limit(limit);
}

/**
 * Deletes a bill only if `userId` owns it (items, participants and assignments cascade).
 * Returns the R2 keys it referenced so they can be removed too, or null when nothing matched.
 */
export async function deleteOwnedBill(slug: string, userId: string): Promise<string[] | null> {
  const db = getDb();
  const owned = and(eq(bills.slug, slug), eq(bills.userId, userId));
  const [bill] = await db
    .select({ id: bills.id, receiptImageKey: bills.receiptImageKey, qrisImageKey: bills.qrisImageKey })
    .from(bills)
    .where(owned)
    .limit(1);
  if (!bill) return null;

  const proofs = await db
    .select({ key: participants.proofImageKey })
    .from(participants)
    .where(and(eq(participants.billId, bill.id), isNotNull(participants.proofImageKey)));
  const deleted = await db.delete(bills).where(and(eq(bills.id, bill.id), owned)).returning({ id: bills.id });
  if (deleted.length === 0) return null;

  return [bill.receiptImageKey, bill.qrisImageKey, ...proofs.map((proof) => proof.key)].filter(
    (key): key is string => Boolean(key)
  );
}
