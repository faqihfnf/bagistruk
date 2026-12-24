import { and, asc, count, desc, eq, exists, gte, inArray, ne, notExists, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { account, receiptScans, savedGroups, savedPaymentMethods, user } from "@/db/schema";
import type { SavedGroup, SavedPaymentMethod } from "@/lib/saved-presets";
import type { ReminderTone } from "@/lib/wa-reminder";
import type { CreateGroupInput, CreatePaymentMethodInput, UpdateGroupInput } from "./schemas";

type PaymentRow = typeof savedPaymentMethods.$inferSelect;

const toMethod = (row: PaymentRow): SavedPaymentMethod => ({
  id: row.id,
  type: row.type,
  label: row.label,
  accountNumber: row.accountNumber,
  accountName: row.accountName,
  qrisPayload: row.qrisPayload,
  isDefault: row.isDefault,
  createdAt: row.createdAt.toISOString(),
});

const ownMethods = (userId: string) => eq(savedPaymentMethods.userId, userId);

/** Default first, then in the order they were saved. */
export async function listPaymentMethods(userId: string): Promise<SavedPaymentMethod[]> {
  const rows = await getDb()
    .select()
    .from(savedPaymentMethods)
    .where(ownMethods(userId))
    .orderBy(desc(savedPaymentMethods.isDefault), asc(savedPaymentMethods.createdAt));
  return rows.map(toMethod);
}

export async function countPaymentMethods(userId: string): Promise<number> {
  const [row] = await getDb().select({ n: count() }).from(savedPaymentMethods).where(ownMethods(userId));
  return row?.n ?? 0;
}

/**
 * Saves a method. `makeDefault` moves the default to it; otherwise it becomes the default only
 * when the account has none yet, so the first method saved is always the one step 3 pre-fills.
 */
export async function insertPaymentMethod(
  userId: string,
  input: CreatePaymentMethodInput
): Promise<SavedPaymentMethod> {
  const db = getDb();
  const values = {
    userId,
    type: input.type,
    label: input.label,
    accountNumber: input.type === "QRIS" ? null : input.accountNumber,
    accountName: input.type === "QRIS" ? null : input.accountName,
    qrisPayload: input.type === "QRIS" ? input.qrisPayload : null,
  };
  const noDefaultYet = notExists(
    db
      .select({ one: sql`1` })
      .from(savedPaymentMethods)
      .where(and(ownMethods(userId), eq(savedPaymentMethods.isDefault, true)))
  );

  if (!input.isDefault) {
    const [row] = await db
      .insert(savedPaymentMethods)
      .values({ ...values, isDefault: sql`${noDefaultYet}` })
      .returning();
    return toMethod(row);
  }

  // One transaction: the partial unique index allows a single default per account.
  const [, inserted] = await db.batch([
    db
      .update(savedPaymentMethods)
      .set({ isDefault: false })
      .where(and(ownMethods(userId), eq(savedPaymentMethods.isDefault, true))),
    db.insert(savedPaymentMethods).values({ ...values, isDefault: true }).returning(),
  ]);
  return toMethod(inserted[0]);
}

export async function setDefaultPaymentMethod(userId: string, id: string): Promise<SavedPaymentMethod | null> {
  const db = getDb();
  const target = and(ownMethods(userId), eq(savedPaymentMethods.id, id));
  const [, updated] = await db.batch([
    // Only clears the old default when the new one exists, so a bad id never leaves none.
    db
      .update(savedPaymentMethods)
      .set({ isDefault: false })
      .where(
        and(
          ownMethods(userId),
          eq(savedPaymentMethods.isDefault, true),
          ne(savedPaymentMethods.id, id),
          exists(db.select({ one: sql`1` }).from(savedPaymentMethods).where(target))
        )
      ),
    db.update(savedPaymentMethods).set({ isDefault: true }).where(target).returning(),
  ]);
  return updated[0] ? toMethod(updated[0]) : null;
}

/** Deletes a method; if it was the default, the oldest remaining one takes over. */
export async function deletePaymentMethod(userId: string, id: string): Promise<boolean> {
  const db = getDb();
  const [deleted] = await db.batch([
    db
      .delete(savedPaymentMethods)
      .where(and(ownMethods(userId), eq(savedPaymentMethods.id, id)))
      .returning({ id: savedPaymentMethods.id }),
    db
      .update(savedPaymentMethods)
      .set({ isDefault: true })
      .where(
        and(
          inArray(
            savedPaymentMethods.id,
            db
              .select({ id: savedPaymentMethods.id })
              .from(savedPaymentMethods)
              .where(ownMethods(userId))
              .orderBy(asc(savedPaymentMethods.createdAt))
              .limit(1)
          ),
          notExists(
            db
              .select({ one: sql`1` })
              .from(savedPaymentMethods)
              .where(and(ownMethods(userId), eq(savedPaymentMethods.isDefault, true)))
          )
        )
      ),
  ]);
  return deleted.length > 0;
}

const groupColumns = { id: savedGroups.id, name: savedGroups.name, members: savedGroups.members };
const ownGroup = (userId: string, id: string) => and(eq(savedGroups.userId, userId), eq(savedGroups.id, id));

export async function listGroups(userId: string): Promise<SavedGroup[]> {
  return getDb().select(groupColumns).from(savedGroups).where(eq(savedGroups.userId, userId)).orderBy(asc(savedGroups.createdAt));
}

export async function countGroups(userId: string): Promise<number> {
  const [row] = await getDb().select({ n: count() }).from(savedGroups).where(eq(savedGroups.userId, userId));
  return row?.n ?? 0;
}

export async function insertGroup(userId: string, input: CreateGroupInput): Promise<SavedGroup> {
  const [row] = await getDb()
    .insert(savedGroups)
    .values({ userId, name: input.name, members: input.members })
    .returning(groupColumns);
  return row;
}

export async function updateGroup(userId: string, id: string, patch: UpdateGroupInput): Promise<SavedGroup | null> {
  const [row] = await getDb()
    .update(savedGroups)
    .set({ ...patch, updatedAt: new Date() })
    .where(ownGroup(userId, id))
    .returning(groupColumns);
  return row ?? null;
}

export async function deleteGroup(userId: string, id: string): Promise<boolean> {
  const rows = await getDb().delete(savedGroups).where(ownGroup(userId, id)).returning({ id: savedGroups.id });
  return rows.length > 0;
}

export interface AccountProfile {
  name: string;
  email: string;
  reminderTone: ReminderTone;
  hasGoogle: boolean;
}

export async function findAccountProfile(userId: string): Promise<AccountProfile | null> {
  const db = getDb();
  const [row] = await db
    .select({
      name: user.name,
      email: user.email,
      reminderTone: user.reminderTone,
      hasGoogle: exists(
        db
          .select({ one: sql`1` })
          .from(account)
          .where(and(eq(account.userId, user.id), eq(account.providerId, "google")))
      ).mapWith(Boolean),
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  return row ?? null;
}

export async function updateReminderTone(userId: string, tone: ReminderTone): Promise<void> {
  await getDb().update(user).set({ reminderTone: tone, updatedAt: new Date() }).where(eq(user.id, userId));
}

export async function countScansSince(userId: string, since: Date): Promise<number> {
  const [row] = await getDb()
    .select({ n: count() })
    .from(receiptScans)
    .where(and(eq(receiptScans.userId, userId), gte(receiptScans.createdAt, since)));
  return row?.n ?? 0;
}

/**
 * Takes one scan from the quota in a single statement: the row is only inserted while the
 * account is under `limit`. Returns the row id, or null when the quota is used up. Two scans
 * racing at the last slot can both pass; the per-minute rate limit keeps that to a few.
 */
export async function reserveScan(userId: string, since: Date, limit: number): Promise<string | null> {
  const result = await getDb().execute<{ id: string }>(sql`
    insert into ${receiptScans} (${sql.identifier(receiptScans.userId.name)})
    select ${userId}
    where (
      select count(*) from ${receiptScans}
      where ${receiptScans.userId} = ${userId} and ${receiptScans.createdAt} >= ${since.toISOString()}
    ) < ${limit}
    returning ${sql.identifier(receiptScans.id.name)}
  `);
  return result.rows[0]?.id ?? null;
}

export async function releaseScan(id: string): Promise<void> {
  await getDb().delete(receiptScans).where(eq(receiptScans.id, id));
}
