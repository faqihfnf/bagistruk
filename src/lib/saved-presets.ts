import type { DraftPayment } from "./bill-draft";
import { QrisFormatError, inspectQris } from "./qris";
import type { ScanQuota } from "./scan-quota";

export const MAX_PAYMENT_METHODS = 10;
export const MAX_GROUPS = 20;
export const MAX_GROUP_MEMBERS = 50;
export const MAX_MEMBER_NAME = 80;

export type PaymentMethodType = "BANK" | "EWALLET" | "QRIS";

export const PAYMENT_METHOD_TYPES: Array<{ value: PaymentMethodType; label: string }> = [
  { value: "BANK", label: "Bank" },
  { value: "EWALLET", label: "E-wallet" },
  { value: "QRIS", label: "QRIS" },
];

/** A transfer destination the host saved; serializable for client components. */
export interface SavedPaymentMethod {
  id: string;
  type: PaymentMethodType;
  label: string;
  accountNumber: string | null;
  accountName: string | null;
  qrisPayload: string | null;
  isDefault: boolean;
  createdAt: string;
}

export interface SavedGroup {
  id: string;
  name: string;
  members: string[];
}

/** Saved presets the scan flow offers in step 3. */
export interface ScanPresets {
  payments: SavedPaymentMethod[];
  groups: SavedGroup[];
}

/** Everything the scan flow loads from the account up front. */
export interface ScanSetup {
  presets: ScanPresets;
  quota: ScanQuota;
}

/** Common Indonesian banks and e-wallets, offered as suggestions (any name is accepted). */
export const BANK_PROVIDERS = ["BCA", "BRI", "BNI", "Mandiri", "BSI", "CIMB Niaga", "Bank Jago", "SeaBank"] as const;
export const EWALLET_PROVIDERS = ["GoPay", "OVO", "DANA", "ShopeePay"] as const;
export const PAYMENT_PROVIDERS = [...BANK_PROVIDERS, ...EWALLET_PROVIDERS];

/** The part of the bill's payment form a saved method fills; the other half is left alone. */
export function paymentPatchFor(method: SavedPaymentMethod): Partial<DraftPayment> {
  if (method.type === "QRIS") return { qrisPayload: method.qrisPayload, qrisImageKey: null };
  return {
    methodLabel: method.label,
    accountNumber: method.accountNumber ?? "",
    accountName: method.accountName ?? "",
  };
}

export function isPaymentEmpty(payment: DraftPayment): boolean {
  return (
    !payment.methodLabel.trim() &&
    !payment.accountNumber.trim() &&
    !payment.accountName.trim() &&
    !payment.qrisPayload &&
    !payment.qrisImageKey
  );
}

export function isMethodApplied(method: SavedPaymentMethod, payment: DraftPayment): boolean {
  if (method.type === "QRIS") return payment.qrisPayload === method.qrisPayload;
  return (
    payment.methodLabel.trim() === method.label &&
    payment.accountNumber.trim() === (method.accountNumber ?? "") &&
    payment.accountName.trim() === (method.accountName ?? "")
  );
}

const nameKey = (name: string) => name.trim().toLocaleLowerCase("id-ID");

/** Trimmed, non-empty names with case-insensitive duplicates removed, first spelling kept. */
export function uniqueNames(names: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of names) {
    const name = raw.trim().replace(/\s+/g, " ");
    if (!name || seen.has(nameKey(name))) continue;
    seen.add(nameKey(name));
    result.push(name);
  }
  return result;
}

/** "Rina, Dimas\nAyu" -> ["Rina", "Dimas", "Ayu"]. */
export function parseMemberList(text: string): string[] {
  return uniqueNames(text.split(/[,\n]/));
}

/** Group members not yet in the bill, up to the room left under the participant cap. */
export function membersToAdd(existing: string[], members: string[], room: number): string[] {
  const present = new Set(existing.map(nameKey));
  return uniqueNames(members)
    .filter((name) => !present.has(nameKey(name)))
    .slice(0, Math.max(0, room));
}

/** "WARUNG CONTOH, JAKARTA" from a QRIS payload, or null when it cannot be read. */
export function describeQris(payload: string | null): string | null {
  if (!payload) return null;
  try {
    const { merchantName, merchantCity } = inspectQris(payload);
    return [merchantName, merchantCity].filter(Boolean).join(", ") || null;
  } catch (error) {
    if (error instanceof QrisFormatError) return null;
    throw error;
  }
}
