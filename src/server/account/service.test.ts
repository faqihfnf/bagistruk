import { beforeEach, describe, expect, it, vi } from "vitest";
import * as repository from "./repository";
import {
  addGroup,
  addPaymentMethod,
  editGroup,
  getScanQuota,
  makeDefaultPaymentMethod,
  refundScan,
  removeGroup,
  removePaymentMethod,
  reserveScan,
} from "./service";

vi.mock("./repository", () => ({
  countPaymentMethods: vi.fn(),
  insertPaymentMethod: vi.fn(),
  setDefaultPaymentMethod: vi.fn(),
  deletePaymentMethod: vi.fn(),
  countGroups: vi.fn(),
  insertGroup: vi.fn(),
  updateGroup: vi.fn(),
  deleteGroup: vi.fn(),
  countScansSince: vi.fn(),
  reserveScan: vi.fn(),
  releaseScan: vi.fn(),
}));

const repo = vi.mocked(repository);
const ID = "3f2b8c1e-7d4a-4c9b-8e2f-1a2b3c4d5e6f";
const bank = { type: "BANK", label: "BCA", accountNumber: "1", accountName: "Budi", isDefault: false } as const;

beforeEach(() => vi.clearAllMocks());

describe("saved payment methods", () => {
  it("stops at ten per account", async () => {
    repo.countPaymentMethods.mockResolvedValue(10);
    await expect(addPaymentMethod("user-1", bank)).rejects.toMatchObject({ status: 409 });
    expect(repo.insertPaymentMethod).not.toHaveBeenCalled();

    repo.countPaymentMethods.mockResolvedValue(9);
    await addPaymentMethod("user-1", bank);
    expect(repo.insertPaymentMethod).toHaveBeenCalledWith("user-1", bank);
  });

  it("answers 404 for ids that are malformed or belong to someone else", async () => {
    await expect(makeDefaultPaymentMethod("user-1", "1; drop table")).rejects.toMatchObject({ status: 404 });
    expect(repo.setDefaultPaymentMethod).not.toHaveBeenCalled();

    repo.setDefaultPaymentMethod.mockResolvedValue(null);
    await expect(makeDefaultPaymentMethod("user-1", ID)).rejects.toMatchObject({ status: 404 });
    repo.deletePaymentMethod.mockResolvedValue(false);
    await expect(removePaymentMethod("user-1", ID)).rejects.toMatchObject({ status: 404 });
  });
});

describe("saved groups", () => {
  it("stops at twenty groups and 404s on other accounts' groups", async () => {
    repo.countGroups.mockResolvedValue(20);
    await expect(addGroup("user-1", { name: "Kos", members: [] })).rejects.toMatchObject({ status: 409 });

    repo.updateGroup.mockResolvedValue(null);
    await expect(editGroup("user-1", ID, { name: "Baru" })).rejects.toMatchObject({ status: 404 });
    repo.deleteGroup.mockResolvedValue(false);
    await expect(removeGroup("user-1", ID)).rejects.toMatchObject({ status: 404 });
  });
});

describe("scan quota", () => {
  const now = new Date("2026-12-25T05:00:00Z");

  it("counts this WIB month's scans", async () => {
    repo.countScansSince.mockResolvedValue(7);
    expect(await getScanQuota("user-1", now)).toEqual({ used: 7, limit: 20, resetAt: "2026-12-31T17:00:00.000Z" });
    expect(repo.countScansSince).toHaveBeenCalledWith("user-1", new Date("2026-11-30T17:00:00Z"));
  });

  it("refuses the 21st scan with the reset date and the manual path", async () => {
    repo.reserveScan.mockResolvedValue("scan-1");
    expect(await reserveScan("user-1", now)).toBe("scan-1");
    expect(repo.reserveScan).toHaveBeenCalledWith("user-1", new Date("2026-11-30T17:00:00Z"), 20);

    repo.reserveScan.mockResolvedValue(null);
    const error = await reserveScan("user-1", now).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ status: 429, code: "QUOTA_EXCEEDED" });
    expect((error as Error).message).toContain("1 Januari 2027");
    expect((error as Error).message).toContain("manual");
    expect((error as { headers: Record<string, string> }).headers["Retry-After"]).toBe(String(6.5 * 24 * 3600));
  });

  it("logs a failed refund instead of hiding the scan error behind it", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    repo.releaseScan.mockRejectedValue(new Error("neon down"));
    await expect(refundScan("scan-1")).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});
