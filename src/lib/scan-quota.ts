/** Free AI scans per account per calendar month. Manual entry is never limited. */
export const SCAN_QUOTA_PER_MONTH = 20;

/** WIB is UTC+7 all year (Indonesia has no daylight saving time). */
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export interface QuotaWindow {
  /** First instant of the current month in WIB. */
  start: Date;
  /** First instant of next month in WIB, when the count starts over. */
  resetAt: Date;
}

export function quotaWindow(now: Date): QuotaWindow {
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  const year = wib.getUTCFullYear();
  const month = wib.getUTCMonth();
  return {
    start: new Date(Date.UTC(year, month, 1) - WIB_OFFSET_MS),
    resetAt: new Date(Date.UTC(year, month + 1, 1) - WIB_OFFSET_MS),
  };
}

export interface ScanQuota {
  used: number;
  limit: number;
  /** ISO time the quota resets. */
  resetAt: string;
}

export function scansLeft(quota: ScanQuota): number {
  return Math.max(0, quota.limit - quota.used);
}
