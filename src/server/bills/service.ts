import { buildBillView, type BillView, type PaymentStatus } from "@/lib/bill-view";
import { calculateSplit } from "@/lib/split-calculator";
import { MissingEnvError } from "@/server/env";
import { generateHostToken, hashHostToken, verifyHostToken } from "@/server/host-token";
import { HttpError } from "@/server/http";
import { createViewUrl } from "@/server/r2";
import { BILL_SLUG_PATTERN, createBillSlug } from "@/server/slug";
import {
  findBillAccess,
  findBillBySlug,
  findParticipant,
  insertBillGraph,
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
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const participantNotFound = () =>
  new HttpError(404, "NOT_FOUND", "Nama peserta tidak ditemukan di tagihan ini.");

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
    participants: people.map((p, index) => ({
      ...p,
      calculatedTotal: split.participants[index].finalTotal,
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

async function requireHost(slug: string, token: string | null): Promise<BillAccess> {
  if (!token) {
    throw new HttpError(401, "UNAUTHORIZED", "Token kelola tidak ditemukan. Buka lagi tautan kelola dari Host.");
  }
  if (!BILL_SLUG_PATTERN.test(slug)) throw notFound();
  const access = await findBillAccess(slug);
  if (!access) throw notFound();
  if (!(await verifyHostToken(token, access.hostSecretHash))) {
    throw new HttpError(401, "UNAUTHORIZED", "Tautan kelola tidak cocok dengan tagihan ini.");
  }
  return access;
}

export async function getPublicBill(slug: string, now: Date = new Date()): Promise<PublicBillPayload> {
  const bill = await loadBill(slug);
  return { bill: buildBillView(bill, now), media: await resolveMedia(bill, now) };
}

export async function getManagedBill(
  slug: string,
  token: string | null,
  now: Date = new Date()
): Promise<ManagedBillPayload> {
  await requireHost(slug, token);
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

  return { bill: buildBillView(bill, now), media, proofUrls };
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
  token: string | null,
  participantId: string,
  status: PaymentStatus,
  now: Date = new Date()
): Promise<{ status: PaymentStatus; paidAt: string | null }> {
  const access = await requireHost(slug, token);
  if (!UUID_PATTERN.test(participantId)) throw participantNotFound();
  const updated = await updateParticipantPayment(access.id, participantId, {
    paymentStatus: status,
    paidAt: status === "PAID" ? now : null,
  });
  if (!updated) throw participantNotFound();
  return { status: updated.paymentStatus, paidAt: updated.paidAt?.toISOString() ?? null };
}
