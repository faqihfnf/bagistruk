import { beforeEach, describe, expect, it, vi } from "vitest";
import { hashHostToken } from "@/server/host-token";
import * as r2 from "@/server/r2";
import { BILL_HISTORY_LIMIT } from "@/lib/bill-history";
import { billRecord } from "@/test/bill-record";
import { validBillPayload } from "./fixtures";
import * as repository from "./repository";
import { createBillSchema } from "./schemas";
import {
  claimPayment,
  createBill,
  deleteOwnedBill,
  getManagedBill,
  getPublicBill,
  listOwnerBills,
  setParticipantStatus,
  type HostAuth,
} from "./service";

vi.mock("./repository", () => ({
  insertBillGraph: vi.fn(),
  findBillBySlug: vi.fn(),
  findBillAccess: vi.fn(),
  findParticipant: vi.fn(),
  updateParticipantPayment: vi.fn(),
  listBillSummaries: vi.fn(),
  deleteOwnedBill: vi.fn(),
}));

vi.mock("@/server/r2", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/r2")>()),
  deleteObject: vi.fn(),
}));

const repo = vi.mocked(repository);
const PARTICIPANT = "3f2b8c1e-7d4a-4c9b-8e2f-1a2b3c4d5e6f";
const now = new Date("2026-12-24T05:00:00Z");

async function accessFor(
  token: string,
  expiresAt = new Date("2027-03-24T05:00:00Z"),
  userId: string | null = null
) {
  return { id: "bill-1", hostSecretHash: await hashHostToken(token), expiresAt, userId, ownerTone: null };
}

/** Auth from the manage link alone, with nobody signed in. */
const byToken = (token: string | null): HostAuth => ({ token, viewerId: async () => null });
const bySession = (userId: string | null, token: string | null = null): HostAuth => ({
  token,
  viewerId: vi.fn(async () => userId),
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe("createBill", () => {
  it("stores server-computed totals and only the hash of the host token", async () => {
    const input = createBillSchema.parse(validBillPayload());
    const { slug, hostToken } = await createBill(input, "user-1", now);

    const graph = repo.insertBillGraph.mock.calls[0][0];
    expect(slug).toMatch(/^makan-siang-tim-[2-9a-z]{8}$/);
    expect(graph.bill.hostSecretHash).toBe(await hashHostToken(hostToken));
    expect(JSON.stringify(graph)).not.toContain(hostToken);
    expect(graph.bill.computedTotal).toBe(33_000);
    expect(graph.bill.userId).toBe("user-1");
    expect(graph.bill.expiresAt.toISOString()).toBe("2027-01-23T05:00:00.000Z");
    expect(graph.participants.map((p) => p.calculatedTotal)).toEqual([24_334, 4_333, 4_333]);
    expect(graph.participants.reduce((sum, p) => sum + (p.calculatedTotal ?? 0), 0)).toBe(33_000);
    expect(graph.participants[0].avatarColor).toBe("#FDE047");
    expect(graph.items[1]).toMatchObject({ unitPrice: 10_000, confidence: "LOW", sortOrder: 1 });
    expect(graph.assignments.every((a) => a.billItemId && a.participantId)).toBe(true);
  });

  it("stores the host's own share as already paid", async () => {
    const payload = validBillPayload();
    const people = payload.participants as Array<Record<string, unknown>>;
    people[0] = { ...people[0], isHost: true };
    await createBill(createBillSchema.parse(payload), "user-1", now);

    const stored = repo.insertBillGraph.mock.calls[0][0].participants;
    expect(stored[0]).toMatchObject({ isHost: true, paymentStatus: "PAID", paidAt: now });
    expect(stored[1]).toMatchObject({ isHost: false });
    expect(stored[1].paymentStatus).toBeUndefined();
  });

  it("falls back to the merchant name when the title is empty", async () => {
    const payload = { ...validBillPayload(), title: "  " };
    await createBill(createBillSchema.parse(payload), "user-1", now);
    expect(repo.insertBillGraph.mock.calls[0][0].bill.title).toBe("Ayam Bakar Mas Mono");
  });
});

describe("reading bills", () => {
  const stubR2 = () => {
    vi.stubEnv("R2_ACCOUNT_ID", "acct");
    vi.stubEnv("R2_ACCESS_KEY_ID", "key");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "secret");
    vi.stubEnv("R2_BUCKET_NAME", "bagistruk-receipts");
  };
  const withImages = (expiresAt: Date) => ({
    ...billRecord({ receiptImageKey: "receipts/2026/12/r.webp", qrisImageKey: "qris/2026/12/q.webp", expiresAt }),
    hostSecretHash: "unused",
  });

  it("signs image URLs while the bill is live", async () => {
    stubR2();
    repo.findBillBySlug.mockResolvedValue(withImages(new Date("2027-01-23T05:00:00Z")));
    const { media } = await getPublicBill("makan-siang-abcd2345", now);
    expect(media.receiptImageUrl).toContain("/bagistruk-receipts/receipts/2026/12/r.webp?");
    expect(media.qrisImageUrl).toContain("X-Amz-Signature=");
    expect(media.unavailableReason).toBeNull();
  });

  it("stops signing image URLs once the bill has expired, as R2 has deleted them", async () => {
    stubR2();
    const expired = withImages(new Date("2026-12-01T00:00:00Z"));
    repo.findBillBySlug.mockResolvedValue(expired);
    const publicView = await getPublicBill("makan-siang-abcd2345", now);
    expect(publicView.bill.isExpired).toBe(true);
    expect(publicView.media).toEqual({ qrisImageUrl: null, receiptImageUrl: null, unavailableReason: null });

    repo.findBillAccess.mockResolvedValue(await accessFor("tok", expired.expiresAt));
    const managed = await getManagedBill("makan-siang-abcd2345", byToken("tok"), now);
    expect(managed.proofUrls).toEqual({});
  });

  it("explains missing R2 settings instead of failing the whole page", async () => {
    repo.findBillBySlug.mockResolvedValue(withImages(new Date("2027-01-23T05:00:00Z")));
    const { media } = await getPublicBill("makan-siang-abcd2345", now);
    expect(media.receiptImageUrl).toBeNull();
    expect(media.unavailableReason).toContain("R2_ACCOUNT_ID");
  });

  it("returns 404 for malformed or unknown slugs without leaking details", async () => {
    await expect(getPublicBill("../etc")).rejects.toMatchObject({ status: 404 });
    repo.findBillBySlug.mockResolvedValue(null);
    await expect(getPublicBill("tidak-ada-abcd2345")).rejects.toMatchObject({ status: 404 });
  });

  it("rejects the manage view without the right token", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("rahasia"));
    await expect(getManagedBill("makan-abcd2345", byToken(null))).rejects.toMatchObject({ status: 401 });
    await expect(getManagedBill("makan-abcd2345", byToken("salah"))).rejects.toMatchObject({
      status: 401,
      message: "Tautan kelola tidak cocok dengan tagihan ini.",
    });
  });
});

describe("owner access", () => {
  beforeEach(() => {
    repo.findBillBySlug.mockResolvedValue({ ...billRecord(), hostSecretHash: "unused" });
  });

  it("lets the signed-in owner manage the bill without the private link", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("rahasia", undefined, "user-1"));
    const managed = await getManagedBill("makan-abcd2345", bySession("user-1"), now);
    expect(managed.bill.slug).toBe(billRecord().slug);
    expect(managed.grantedBy).toBe("account");
    expect(managed.defaultTone).toBe("santai");
  });

  it("starts WhatsApp reminders in the owner's preferred tone", async () => {
    repo.findBillAccess.mockResolvedValue({ ...(await accessFor("rahasia", undefined, "user-1")), ownerTone: "formal" });
    expect((await getManagedBill("makan-abcd2345", byToken("rahasia"), now)).defaultTone).toBe("formal");
  });

  it("checks a valid token before touching the session", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("rahasia", undefined, "user-1"));
    const auth = bySession("user-2", "rahasia");
    expect((await getManagedBill("makan-abcd2345", auth, now)).grantedBy).toBe("token");
    expect(auth.viewerId).not.toHaveBeenCalled();
  });

  it("asks visitors to log in or paste the link, but tells other accounts login will not help", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("rahasia", undefined, "user-1"));
    await expect(getManagedBill("makan-abcd2345", bySession(null), now)).rejects.toMatchObject({
      status: 401,
      message: expect.stringContaining("masuk dengan akun yang membuat tagihan ini"),
    });
    await expect(getManagedBill("makan-abcd2345", bySession("user-2"), now)).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
  });

  it("never lets an account into a bill made before login existed", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("rahasia"));
    await expect(getManagedBill("makan-abcd2345", bySession("user-1"), now)).rejects.toMatchObject({ status: 403 });
    expect((await getManagedBill("makan-abcd2345", bySession("user-1", "rahasia"), now)).grantedBy).toBe("token");
  });
});

describe("bill history", () => {
  const row = (index: number) => ({
    slug: `makan-${String(index).padStart(4, "0")}abcd`,
    title: `Makan ${index}`,
    merchantName: null,
    computedTotal: 90_000,
    createdAt: new Date("2026-12-20T05:00:00Z"),
    expiresAt: new Date("2027-01-19T05:00:00Z"),
    participantCount: 3,
    paidCount: 1,
    pendingCount: 1,
    unpaidAmount: 60_000,
  });

  it("serializes dates and reports when older bills were cut off", async () => {
    repo.listBillSummaries.mockResolvedValue([row(1)]);
    expect(await listOwnerBills("user-1")).toEqual({
      truncated: false,
      bills: [
        {
          slug: "makan-0001abcd",
          title: "Makan 1",
          merchantName: null,
          total: 90_000,
          unpaidAmount: 60_000,
          participantCount: 3,
          paidCount: 1,
          pendingCount: 1,
          createdAt: "2026-12-20T05:00:00.000Z",
          expiresAt: "2027-01-19T05:00:00.000Z",
        },
      ],
    });
    expect(repo.listBillSummaries).toHaveBeenCalledWith("user-1", BILL_HISTORY_LIMIT + 1);

    repo.listBillSummaries.mockResolvedValue(Array.from({ length: BILL_HISTORY_LIMIT + 1 }, (_, i) => row(i)));
    const page = await listOwnerBills("user-1");
    expect(page.truncated).toBe(true);
    expect(page.bills).toHaveLength(BILL_HISTORY_LIMIT);
  });
});

describe("deleting bills", () => {
  const deleteObject = vi.mocked(r2.deleteObject);

  it("refuses bills the account does not own", async () => {
    repo.deleteOwnedBill.mockResolvedValue(null);
    await expect(deleteOwnedBill("makan-abcd2345", "user-2")).rejects.toMatchObject({ status: 404 });
    await expect(deleteOwnedBill("../etc", "user-1")).rejects.toMatchObject({ status: 404 });
    expect(repo.deleteOwnedBill).toHaveBeenCalledTimes(1);
    expect(deleteObject).not.toHaveBeenCalled();
  });

  it("removes the images too, and only reports the ones R2 kept", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    repo.deleteOwnedBill.mockResolvedValue(["receipts/r.webp", "proofs/p.webp"]);
    deleteObject.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("R2 500"));

    expect(await deleteOwnedBill("makan-abcd2345", "user-1")).toEqual({ imagesLeft: 1 });
    expect(deleteObject.mock.calls.map(([key]) => key)).toEqual(["receipts/r.webp", "proofs/p.webp"]);
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});

describe("payment status", () => {
  it("lets a friend mark themselves pending and keeps an earlier proof", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("x"));
    repo.findParticipant.mockResolvedValue({ id: PARTICIPANT, isHost: false, paymentStatus: "UNPAID", proofImageKey: "proofs/old.webp", paidAt: null });
    repo.updateParticipantPayment.mockResolvedValue({ id: PARTICIPANT, isHost: false, paymentStatus: "PENDING", proofImageKey: "proofs/old.webp", paidAt: null });

    const result = await claimPayment("makan-abcd2345", PARTICIPANT, null, now);

    expect(result).toEqual({ status: "PENDING", hasProof: true });
    expect(repo.updateParticipantPayment).toHaveBeenCalledWith("bill-1", PARTICIPANT, {
      paymentStatus: "PENDING",
      proofImageKey: "proofs/old.webp",
      paidAt: null,
    });
  });

  it("refuses claims on paid participants and expired bills", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("x"));
    repo.findParticipant.mockResolvedValue({ id: PARTICIPANT, isHost: false, paymentStatus: "PAID", proofImageKey: null, paidAt: now });
    await expect(claimPayment("makan-abcd2345", PARTICIPANT, null, now)).rejects.toMatchObject({ status: 409 });

    repo.findBillAccess.mockResolvedValue(await accessFor("x", new Date("2026-01-01T00:00:00Z")));
    await expect(claimPayment("makan-abcd2345", PARTICIPANT, null, now)).rejects.toMatchObject({ status: 410 });
    await expect(claimPayment("makan-abcd2345", "not-a-uuid", null, now)).rejects.toMatchObject({ status: 404 });
  });

  it("lets the host confirm or revert, stamping paidAt only for PAID", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("rahasia"));
    repo.findParticipant.mockResolvedValue({ id: PARTICIPANT, isHost: false, paymentStatus: "UNPAID", proofImageKey: null, paidAt: null });
    repo.updateParticipantPayment.mockResolvedValue({ id: PARTICIPANT, isHost: false, paymentStatus: "PAID", proofImageKey: null, paidAt: now });

    const result = await setParticipantStatus("makan-abcd2345", byToken("rahasia"), PARTICIPANT, "PAID", now);
    expect(result).toEqual({ status: "PAID", paidAt: now.toISOString() });

    await setParticipantStatus("makan-abcd2345", byToken("rahasia"), PARTICIPANT, "UNPAID", now);
    expect(repo.updateParticipantPayment).toHaveBeenLastCalledWith("bill-1", PARTICIPANT, {
      paymentStatus: "UNPAID",
      paidAt: null,
    });
  });

  it("never lets the host's own share be claimed or re-marked", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("rahasia"));
    repo.findParticipant.mockResolvedValue({ id: PARTICIPANT, isHost: true, paymentStatus: "PAID", proofImageKey: null, paidAt: now });

    await expect(claimPayment("makan-abcd2345", PARTICIPANT, null, now)).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining("bagian Host sendiri"),
    });
    await expect(
      setParticipantStatus("makan-abcd2345", byToken("rahasia"), PARTICIPANT, "UNPAID", now)
    ).rejects.toMatchObject({ status: 409 });
    expect(repo.updateParticipantPayment).not.toHaveBeenCalled();
  });
});
