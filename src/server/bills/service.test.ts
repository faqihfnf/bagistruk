import { beforeEach, describe, expect, it, vi } from "vitest";
import { hashHostToken } from "@/server/host-token";
import { validBillPayload } from "./fixtures";
import * as repository from "./repository";
import { createBillSchema } from "./schemas";
import { claimPayment, createBill, getManagedBill, getPublicBill, setParticipantStatus } from "./service";

vi.mock("./repository", () => ({
  insertBillGraph: vi.fn(),
  findBillBySlug: vi.fn(),
  findBillAccess: vi.fn(),
  findParticipant: vi.fn(),
  updateParticipantPayment: vi.fn(),
}));

const repo = vi.mocked(repository);
const PARTICIPANT = "3f2b8c1e-7d4a-4c9b-8e2f-1a2b3c4d5e6f";
const now = new Date("2026-12-24T05:00:00Z");

async function accessFor(token: string, expiresAt = new Date("2027-03-24T05:00:00Z")) {
  return { id: "bill-1", hostSecretHash: await hashHostToken(token), expiresAt };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe("createBill", () => {
  it("stores server-computed totals and only the hash of the host token", async () => {
    const input = createBillSchema.parse(validBillPayload());
    const { slug, hostToken } = await createBill(input, now);

    const graph = repo.insertBillGraph.mock.calls[0][0];
    expect(slug).toMatch(/^makan-siang-tim-[2-9a-z]{8}$/);
    expect(graph.bill.hostSecretHash).toBe(await hashHostToken(hostToken));
    expect(JSON.stringify(graph)).not.toContain(hostToken);
    expect(graph.bill.computedTotal).toBe(33_000);
    expect(graph.bill.expiresAt.toISOString()).toBe("2027-03-24T05:00:00.000Z");
    expect(graph.participants.map((p) => p.calculatedTotal)).toEqual([24_334, 4_333, 4_333]);
    expect(graph.participants.reduce((sum, p) => sum + (p.calculatedTotal ?? 0), 0)).toBe(33_000);
    expect(graph.participants[0].avatarColor).toBe("#FDE047");
    expect(graph.items[1]).toMatchObject({ unitPrice: 10_000, confidence: "LOW", sortOrder: 1 });
    expect(graph.assignments.every((a) => a.billItemId && a.participantId)).toBe(true);
  });

  it("falls back to the merchant name when the title is empty", async () => {
    const payload = { ...validBillPayload(), title: "  " };
    await createBill(createBillSchema.parse(payload), now);
    expect(repo.insertBillGraph.mock.calls[0][0].bill.title).toBe("Ayam Bakar Mas Mono");
  });
});

describe("reading bills", () => {
  it("returns 404 for malformed or unknown slugs without leaking details", async () => {
    await expect(getPublicBill("../etc")).rejects.toMatchObject({ status: 404 });
    repo.findBillBySlug.mockResolvedValue(null);
    await expect(getPublicBill("tidak-ada-abcd2345")).rejects.toMatchObject({ status: 404 });
  });

  it("rejects the manage view without the right token", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("rahasia"));
    await expect(getManagedBill("makan-abcd2345", null)).rejects.toMatchObject({ status: 401 });
    await expect(getManagedBill("makan-abcd2345", "salah")).rejects.toMatchObject({ status: 401 });
  });
});

describe("payment status", () => {
  it("lets a friend mark themselves pending and keeps an earlier proof", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("x"));
    repo.findParticipant.mockResolvedValue({ id: PARTICIPANT, paymentStatus: "UNPAID", proofImageKey: "proofs/old.webp", paidAt: null });
    repo.updateParticipantPayment.mockResolvedValue({ id: PARTICIPANT, paymentStatus: "PENDING", proofImageKey: "proofs/old.webp", paidAt: null });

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
    repo.findParticipant.mockResolvedValue({ id: PARTICIPANT, paymentStatus: "PAID", proofImageKey: null, paidAt: now });
    await expect(claimPayment("makan-abcd2345", PARTICIPANT, null, now)).rejects.toMatchObject({ status: 409 });

    repo.findBillAccess.mockResolvedValue(await accessFor("x", new Date("2026-01-01T00:00:00Z")));
    await expect(claimPayment("makan-abcd2345", PARTICIPANT, null, now)).rejects.toMatchObject({ status: 410 });
    await expect(claimPayment("makan-abcd2345", "not-a-uuid", null, now)).rejects.toMatchObject({ status: 404 });
  });

  it("lets the host confirm or revert, stamping paidAt only for PAID", async () => {
    repo.findBillAccess.mockResolvedValue(await accessFor("rahasia"));
    repo.updateParticipantPayment.mockResolvedValue({ id: PARTICIPANT, paymentStatus: "PAID", proofImageKey: null, paidAt: now });

    const result = await setParticipantStatus("makan-abcd2345", "rahasia", PARTICIPANT, "PAID", now);
    expect(result).toEqual({ status: "PAID", paidAt: now.toISOString() });

    await setParticipantStatus("makan-abcd2345", "rahasia", PARTICIPANT, "UNPAID", now);
    expect(repo.updateParticipantPayment).toHaveBeenLastCalledWith("bill-1", PARTICIPANT, {
      paymentStatus: "UNPAID",
      paidAt: null,
    });
  });
});
