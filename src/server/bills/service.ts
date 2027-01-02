import { BILL_HISTORY_LIMIT, type BillSummary } from "@/lib/bill-history";
import { buildBillView, type BillView, type PaymentStatus } from "@/lib/bill-view";
import { calculateSplit } from "@/lib/split-calculator";
import type { ReminderTone } from "@/lib/wa-reminder";
import { MissingEnvError } from "@/server/env";
import { generateHostToken, hashHostToken, verifyHostToken } from "@/server/host-token";
import { HttpError } from "@/server/http";
import { createViewUrl, deleteObject } from "@/server/r2";
import { BILL_SLUG_PATTERN, createBillSlug } from "@/server/slug";
import {
  deleteOwnedBill as deleteOwnedBillRecord,
  findBillAccess,
  findBillBySlug,
  findParticipant,
  insertBillGraph,
  listBillSummaries,
  updateParticipantPayment,
  type BillAccess,
  type StoredBill,
} from "./repository";
import type { CreateBillInput } from "./schemas";

/**
 * Matches the R2 lifecycle rule from the PRD (images deleted 30 days after upload), so a bill
 * that still accepts claims never points at a receipt, QRIS or proof image that is gone.
 */
export const BILL_TTL_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface BillMedia {
  qrisImageUrl: string | null;
  receiptImageUrl: string | null;
  /** Set when stored images exist but cannot be shown (e.g. R2 not configured). */
  unavailableReason: string | null;
}

export interface PublicBillPayload {
  bill: BillView;
  media: BillMedia;
}

export interface ManagedBillPayload extends PublicBillPayload {
  proofUrls: Record<string, string>;
  /** "account" means the owner got in by being signed in, so the browser may hold no valid token. */
  grantedBy: HostGrant;
  /** Starting tone for WhatsApp reminders, from the owner's settings. */
  defaultTone: ReminderTone;
}

export type HostGrant = "token" | "account";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const participantNotFound = () =>
  new HttpError(404, "NOT_FOUND", "Nama peserta tidak ditemukan di tagihan ini.");

const hostShare = () =>
  new HttpError(409, "CONFLICT", "Ini bagian Host sendiri, jadi tidak perlu dibayar atau dikonfirmasi.");

const notFound = () =>
  new HttpError(404, "NOT_FOUND", "Tagihan tidak ditemukan. Cek lagi link dari Host.");

export async function createBill(
  input: CreateBillInput,
  ownerId: string | null,
  now: Date = new Date()
): Promise<{ slug: string; hostToken: string }> {
  const billId = crypto.randomUUID();
  const itemIds = new Map(input.items.map((item) => [item.clientId, crypto.randomUUID()]));
  const participantIds = new Map(input.participants.map((p) => [p.clientId, crypto.randomUUID()]));
  const idOf = (ids: Map<string, string>, clientId: string) => {
    const id = ids.get(clientId);
    if (!id) throw new HttpError(400, "INVALID_INPUT", "Pembagian merujuk data yang tidak ada.");
    return id;
  };

  const items = input.items.map((item, index) => ({
    id: idOf(itemIds, item.clientId),
    billId,
    name: item.name,
    qty: item.qty,
    unitPrice: Math.round(item.lineTotal / item.qty),
    lineTotal: item.lineTotal,
    confidence: item.confidence,
    sortOrder: index,
  }));
  const adjustments = input.adjustments.map((adj) => ({ id: crypto.randomUUID(), billId, ...adj }));
  const assignments = input.assignments.map((a) => ({
    id: crypto.randomUUID(),
    billItemId: idOf(itemIds, a.itemClientId),
    participantId: idOf(participantIds, a.participantClientId),
    shareWeight: a.shareWeight,
  }));
  const people = input.participants.map((p, index) => ({
    id: idOf(participantIds, p.clientId),
    billId,
    name: p.name,
    avatarColor: p.avatarColor.toUpperCase(),
    isHost: p.isHost,
    sortOrder: index,
  }));

  const split = calculateSplit(items, adjustments, people, assignments);
  if (split.unassignedItemIds.length > 0) {
    throw new HttpError(400, "INVALID_INPUT", "Masih ada menu yang belum dipilih siapa pun.");
  }

  const title = input.title || input.merchantName || "Tagihan patungan";
  const slug = createBillSlug(title);
  const hostToken = generateHostToken();

  await insertBillGraph({
    bill: {
      id: billId,
      slug,
      hostSecretHash: await hashHostToken(hostToken),
      title,
      merchantName: input.merchantName,
      receiptImageKey: input.receiptImageKey,
      paymentMethodLabel: input.payment.methodLabel,
      paymentAccountNumber: input.payment.accountNumber,
      paymentAccountName: input.payment.accountName,
      qrisRawPayload: input.payment.qrisPayload,
      qrisImageKey: input.payment.qrisImageKey,
      receiptGrandTotal: input.receiptGrandTotal,
      computedTotal: split.computedGrandTotal,
      userId: ownerId,
      createdAt: now,
      expiresAt: new Date(now.getTime() + BILL_TTL_DAYS * DAY_MS),
    },
    items,
    adjustments,
    // The host paid the whole receipt, so their own share is settled from the start.
    participants: people.map((p, index) => ({
      ...p,
      calculatedTotal: split.participants[index].finalTotal,
      ...(p.isHost ? { paymentStatus: "PAID" as const, paidAt: now } : {}),
    })),
    assignments,
  });

  return { slug, hostToken };
}

async function loadBill(slug: string): Promise<StoredBill> {
  if (!BILL_SLUG_PATTERN.test(slug)) throw notFound();
  const bill = await findBillBySlug(slug);
  if (!bill) throw notFound();
  return bill;
}

const isExpired = (bill: { expiresAt: Date }, now: Date) => bill.expiresAt.getTime() <= now.getTime();

async function resolveMedia(bill: StoredBill, now: Date): Promise<BillMedia> {
  const empty: BillMedia = { qrisImageUrl: null, receiptImageUrl: null, unavailableReason: null };
  // Past expiry the lifecycle rule has deleted the images; signing URLs would only yield 404s.
  if (isExpired(bill, now) || (!bill.qrisImageKey && !bill.receiptImageKey)) return empty;

  try {
    return {
      qrisImageUrl: bill.qrisImageKey ? await createViewUrl(bill.qrisImageKey) : null,
      receiptImageUrl: bill.receiptImageKey ? await createViewUrl(bill.receiptImageKey) : null,
      unavailableReason: null,
    };
  } catch (error) {
    if (error instanceof MissingEnvError) return { ...empty, unavailableReason: error.message };
    throw error;
  }
}

/**
 * How a request proves it may manage a bill: the private host token from the manage link, or a
 * signed-in session belonging to the bill's owner. The session is only looked up when needed.
 */
export interface HostAuth {
  token: string | null;
  viewerId: () => Promise<string | null>;
}

async function requireHost(slug: string, auth: HostAuth): Promise<{ access: BillAccess; grantedBy: HostGrant }> {
  if (!BILL_SLUG_PATTERN.test(slug)) throw notFound();
  const access = await findBillAccess(slug);
  if (!access) throw notFound();
  if (auth.token && (await verifyHostToken(auth.token, access.hostSecretHash))) {
    return { access, grantedBy: "token" };
  }
  const viewerId = await auth.viewerId();
  if (access.userId && access.userId === viewerId) return { access, grantedBy: "account" };

  // 403 tells the page that logging in again would not help: someone else's account is active.
  if (viewerId) {
    throw new HttpError(
      403,
      "FORBIDDEN",
      auth.token
        ? "Tautan kelola tidak cocok, dan tagihan ini dibuat dari akun lain."
        : "Tagihan ini dibuat dari akun lain. Tempel tautan kelola pribadinya untuk mengelola."
    );
  }
  throw new HttpError(
    401,
    "UNAUTHORIZED",
    auth.token
      ? "Tautan kelola tidak cocok dengan tagihan ini."
      : "Buka lagi tautan kelola dari Host, atau masuk dengan akun yang membuat tagihan ini."
  );
}

export async function getPublicBill(slug: string, now: Date = new Date()): Promise<PublicBillPayload> {
  const bill = await loadBill(slug);
  return { bill: buildBillView(bill, now), media: await resolveMedia(bill, now) };
}

export async function getManagedBill(
  slug: string,
  auth: HostAuth,
  now: Date = new Date()
): Promise<ManagedBillPayload> {
  const { access, grantedBy } = await requireHost(slug, auth);
  const bill = await loadBill(slug);
  const media = await resolveMedia(bill, now);

  const proofUrls: Record<string, string> = {};
  const withProof = bill.participants.filter((p) => p.proofImageKey);
  if (withProof.length > 0 && !media.unavailableReason && !isExpired(bill, now)) {
    try {
      for (const p of withProof) proofUrls[p.id] = await createViewUrl(p.proofImageKey as string);
    } catch (error) {
      if (!(error instanceof MissingEnvError)) throw error;
      media.unavailableReason = error.message;
    }
  }

  return { bill: buildBillView(bill, now), media, proofUrls, grantedBy, defaultTone: access.ownerTone ?? "santai" };
}

export async function claimPayment(
  slug: string,
  participantId: string,
  proofImageKey: string | null,
  now: Date = new Date()
): Promise<{ status: PaymentStatus; hasProof: boolean }> {
  if (!BILL_SLUG_PATTERN.test(slug)) throw notFound();
  if (!UUID_PATTERN.test(participantId)) throw participantNotFound();
  const access = await findBillAccess(slug);
  if (!access) throw notFound();
  if (isExpired(access, now)) {
    throw new HttpError(410, "GONE", "Tagihan ini sudah kedaluwarsa. Hubungi Host langsung.");
  }

  const participant = await findParticipant(access.id, participantId);
  if (!participant) throw participantNotFound();
  if (participant.isHost) throw hostShare();
  if (participant.paymentStatus === "PAID") {
    throw new HttpError(409, "CONFLICT", "Pembayaranmu sudah dikonfirmasi lunas oleh Host.");
  }

  const updated = await updateParticipantPayment(access.id, participantId, {
    paymentStatus: "PENDING",
    proofImageKey: proofImageKey ?? participant.proofImageKey,
    paidAt: null,
  });
  if (!updated) throw participantNotFound();
  return { status: updated.paymentStatus, hasProof: updated.proofImageKey !== null };
}

export async function setParticipantStatus(
  slug: string,
  auth: HostAuth,
  participantId: string,
  status: PaymentStatus,
  now: Date = new Date()
): Promise<{ status: PaymentStatus; paidAt: string | null }> {
  const { access } = await requireHost(slug, auth);
  if (!UUID_PATTERN.test(participantId)) throw participantNotFound();
  const participant = await findParticipant(access.id, participantId);
  if (!participant) throw participantNotFound();
  if (participant.isHost) throw hostShare();
  const updated = await updateParticipantPayment(access.id, participantId, {
    paymentStatus: status,
    paidAt: status === "PAID" ? now : null,
  });
  if (!updated) throw participantNotFound();
  return { status: updated.paymentStatus, paidAt: updated.paidAt?.toISOString() ?? null };
}

export async function listOwnerBills(userId: string): Promise<{ bills: BillSummary[]; truncated: boolean }> {
  const rows = await listBillSummaries(userId, BILL_HISTORY_LIMIT + 1);
  return {
    truncated: rows.length > BILL_HISTORY_LIMIT,
    bills: rows.slice(0, BILL_HISTORY_LIMIT).map((row) => ({
      slug: row.slug,
      title: row.title,
      merchantName: row.merchantName,
      total: row.computedTotal,
      unpaidAmount: row.unpaidAmount,
      participantCount: row.participantCount,
      paidCount: row.paidCount,
      pendingCount: row.pendingCount,
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
    })),
  };
}

/**
 * Deletes the bill and then its images. The bill row goes first: once it is gone nobody can
 * reach the images through the app, and any file R2 refuses to delete still expires with the
 * 30-day lifecycle rule, so a failed image delete is logged and reported, not fatal.
 */
export async function deleteOwnedBill(slug: string, userId: string): Promise<{ imagesLeft: number }> {
  if (!BILL_SLUG_PATTERN.test(slug)) throw notFound();
  const keys = await deleteOwnedBillRecord(slug, userId);
  if (!keys) throw new HttpError(404, "NOT_FOUND", "Tagihan tidak ditemukan di akunmu.");

  const results = await Promise.allSettled(keys.map((key) => deleteObject(key)));
  const failures = results.filter((result) => result.status === "rejected");
  if (failures.length > 0) {
    console.error(
      `[bills] ${failures.length}/${keys.length} gambar tagihan ${slug} gagal dihapus dari R2; terhapus otomatis oleh lifecycle 30 hari.`,
      failures.map((failure) => failure.reason)
    );
  }
  return { imagesLeft: failures.length };
}
