import { formatDate } from "@/lib/format-date";
import {
  MAX_GROUPS,
  MAX_PAYMENT_METHODS,
  type SavedGroup,
  type SavedPaymentMethod,
  type ScanSetup,
} from "@/lib/saved-presets";
import { SCAN_QUOTA_PER_MONTH, quotaWindow, type ScanQuota } from "@/lib/scan-quota";
import type { ReminderTone } from "@/lib/wa-reminder";
import { HttpError } from "@/server/http";
import * as repo from "./repository";
import type { CreateGroupInput, CreatePaymentMethodInput, UpdateGroupInput } from "./schemas";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ids come from the URL; anything that is not a UUID cannot exist and must not reach Postgres. */
function checkId(id: string, notFound: () => HttpError): void {
  if (!UUID_PATTERN.test(id)) throw notFound();
}

const methodNotFound = () => new HttpError(404, "NOT_FOUND", "Rekening tersimpan tidak ditemukan. Muat ulang halaman.");
const groupNotFound = () => new HttpError(404, "NOT_FOUND", "Grup tidak ditemukan. Muat ulang halaman.");

export const listPaymentMethods = (userId: string) => repo.listPaymentMethods(userId);

export async function addPaymentMethod(userId: string, input: CreatePaymentMethodInput): Promise<SavedPaymentMethod> {
  if ((await repo.countPaymentMethods(userId)) >= MAX_PAYMENT_METHODS) {
    throw new HttpError(
      409,
      "CONFLICT",
      `Maksimal ${MAX_PAYMENT_METHODS} rekening dan QRIS tersimpan. Hapus yang sudah tidak dipakai dulu.`
    );
  }
  return repo.insertPaymentMethod(userId, input);
}

export async function makeDefaultPaymentMethod(userId: string, id: string): Promise<SavedPaymentMethod> {
  checkId(id, methodNotFound);
  const method = await repo.setDefaultPaymentMethod(userId, id);
  if (!method) throw methodNotFound();
  return method;
}

export async function removePaymentMethod(userId: string, id: string): Promise<void> {
  checkId(id, methodNotFound);
  if (!(await repo.deletePaymentMethod(userId, id))) throw methodNotFound();
}

export const listGroups = (userId: string) => repo.listGroups(userId);

export async function addGroup(userId: string, input: CreateGroupInput): Promise<SavedGroup> {
  if ((await repo.countGroups(userId)) >= MAX_GROUPS) {
    throw new HttpError(409, "CONFLICT", `Maksimal ${MAX_GROUPS} grup. Hapus grup yang sudah tidak dipakai dulu.`);
  }
  return repo.insertGroup(userId, input);
}

export async function editGroup(userId: string, id: string, patch: UpdateGroupInput): Promise<SavedGroup> {
  checkId(id, groupNotFound);
  const group = await repo.updateGroup(userId, id, patch);
  if (!group) throw groupNotFound();
  return group;
}

export async function removeGroup(userId: string, id: string): Promise<void> {
  checkId(id, groupNotFound);
  if (!(await repo.deleteGroup(userId, id))) throw groupNotFound();
}

export async function setReminderTone(userId: string, tone: ReminderTone): Promise<void> {
  await repo.updateReminderTone(userId, tone);
}

export async function getScanQuota(userId: string, now: Date = new Date()): Promise<ScanQuota> {
  const { start, resetAt } = quotaWindow(now);
  return {
    used: await repo.countScansSince(userId, start),
    limit: SCAN_QUOTA_PER_MONTH,
    resetAt: resetAt.toISOString(),
  };
}

/**
 * Takes one AI scan from this month's quota before the paid call is made. Hand the returned
 * id to `refundScan` if the scan then fails, so only scans that produced a receipt count.
 */
export async function reserveScan(userId: string, now: Date = new Date()): Promise<string> {
  const { start, resetAt } = quotaWindow(now);
  const id = await repo.reserveScan(userId, start, SCAN_QUOTA_PER_MONTH);
  if (id) return id;
  throw new HttpError(
    429,
    "QUOTA_EXCEEDED",
    `Kuota ${SCAN_QUOTA_PER_MONTH} scan AI bulan ini sudah habis dan kembali pada ${formatDate(resetAt.toISOString())}. Kamu tetap bisa mengisi struk secara manual.`,
    { headers: { "Retry-After": String(Math.ceil((resetAt.getTime() - now.getTime()) / 1000)) } }
  );
}

/** Gives a failed scan back. Never throws: the user already has an error to deal with. */
export async function refundScan(id: string): Promise<void> {
  try {
    await repo.releaseScan(id);
  } catch (error) {
    console.error(`[scan-quota] Kuota scan ${id} gagal dikembalikan; scan ini tetap terhitung.`, error);
  }
}

export async function loadScanSetup(userId: string, now: Date = new Date()): Promise<ScanSetup> {
  const [payments, groups, quota] = await Promise.all([
    repo.listPaymentMethods(userId),
    repo.listGroups(userId),
    getScanQuota(userId, now),
  ]);
  return { presets: { payments, groups }, quota };
}

export async function getAccountOverview(userId: string, now: Date = new Date()) {
  const [profile, quota] = await Promise.all([repo.findAccountProfile(userId), getScanQuota(userId, now)]);
  if (!profile) throw new HttpError(404, "NOT_FOUND", "Akun tidak ditemukan. Masuk lagi.");
  return { profile, quota };
}
