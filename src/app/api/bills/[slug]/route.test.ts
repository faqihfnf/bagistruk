import { beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@/server/http";

const requireSessionUser = vi.hoisted(() => vi.fn());
const deleteOwnedBill = vi.hoisted(() => vi.fn());
vi.mock("@/server/auth/session", () => ({ requireSessionUser }));
vi.mock("@/server/bills/service", () => ({ deleteOwnedBill, getPublicBill: vi.fn() }));

import { DELETE } from "./route";

const remove = (slug: string) =>
  DELETE(new Request(`http://localhost/api/bills/${slug}`, { method: "DELETE" }), {
    params: Promise.resolve({ slug }),
  });

describe("DELETE /api/bills/[slug]", () => {
  beforeEach(() => {
    requireSessionUser.mockReset().mockResolvedValue({ id: "user-1", name: "Host", email: "h@example.com", image: null });
    deleteOwnedBill.mockReset().mockResolvedValue({ imagesLeft: 0 });
  });

  it("needs a signed-in account, not just the manage link", async () => {
    requireSessionUser.mockRejectedValue(new HttpError(401, "UNAUTHORIZED", "Sesi login berakhir."));
    const response = await remove("makan-abcd2345");
    expect(response.status).toBe(401);
    expect(deleteOwnedBill).not.toHaveBeenCalled();
  });

  it("deletes as the signed-in account", async () => {
    const response = await remove("makan-abcd2345");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ imagesLeft: 0 });
    expect(deleteOwnedBill).toHaveBeenCalledWith("makan-abcd2345", "user-1");
  });

  it("passes on the 404 for bills of other accounts", async () => {
    deleteOwnedBill.mockRejectedValue(new HttpError(404, "NOT_FOUND", "Tagihan tidak ditemukan di akunmu."));
    const response = await remove("makan-abcd2345");
    expect(response.status).toBe(404);
    expect((await response.json()).error.message).toBe("Tagihan tidak ditemukan di akunmu.");
  });
});
