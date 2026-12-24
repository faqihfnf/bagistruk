import { beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@/server/http";

const requireSessionUser = vi.hoisted(() => vi.fn());
vi.mock("@/server/auth/session", () => ({ requireSessionUser }));
const service = vi.hoisted(() => ({
  addPaymentMethod: vi.fn(),
  makeDefaultPaymentMethod: vi.fn(),
  removePaymentMethod: vi.fn(),
  addGroup: vi.fn(),
  editGroup: vi.fn(),
  removeGroup: vi.fn(),
  setReminderTone: vi.fn(),
}));
vi.mock("@/server/account/service", () => service);

import * as groupItem from "./groups/[id]/route";
import * as groups from "./groups/route";
import * as methodItem from "./payment-methods/[id]/route";
import * as methods from "./payment-methods/route";
import * as settings from "./settings/route";

const ID = "3f2b8c1e-7d4a-4c9b-8e2f-1a2b3c4d5e6f";
const req = (method: string, body?: unknown) =>
  new Request("http://localhost/api/x", { method, body: body === undefined ? undefined : JSON.stringify(body) });
const ctx = { params: Promise.resolve({ id: ID }) };

describe("account routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireSessionUser.mockResolvedValue({ id: "user-1", name: "Host", email: "h@example.com", image: null });
  });

  it("all answer 401 before touching data when nobody is signed in", async () => {
    requireSessionUser.mockRejectedValue(new HttpError(401, "UNAUTHORIZED", "Sesi login berakhir."));
    const responses = await Promise.all([
      methods.POST(req("POST", {})),
      methodItem.PATCH(req("PATCH", { isDefault: true }), ctx),
      methodItem.DELETE(req("DELETE"), ctx),
      groups.POST(req("POST", {})),
      groupItem.PATCH(req("PATCH", { name: "x" }), ctx),
      groupItem.DELETE(req("DELETE"), ctx),
      settings.PATCH(req("PATCH", { reminderTone: "formal" })),
    ]);
    expect(responses.map((response) => response.status)).toEqual([401, 401, 401, 401, 401, 401, 401]);
    expect(Object.values(service).every((fn) => fn.mock.calls.length === 0)).toBe(true);
  });

  it("validates before saving and scopes every change to the signed-in account", async () => {
    const invalid = await methods.POST(req("POST", { type: "BANK", label: "BCA" }));
    expect(invalid.status).toBe(400);
    expect(service.addPaymentMethod).not.toHaveBeenCalled();

    service.addGroup.mockResolvedValue({ id: ID, name: "Kos", members: ["Rina"] });
    const created = await groups.POST(req("POST", { name: "Kos", members: ["Rina", "rina"] }));
    expect(created.status).toBe(201);
    expect(service.addGroup).toHaveBeenCalledWith("user-1", { name: "Kos", members: ["Rina"] });

    await methodItem.DELETE(req("DELETE"), ctx);
    expect(service.removePaymentMethod).toHaveBeenCalledWith("user-1", ID);

    const tone = await settings.PATCH(req("PATCH", { reminderTone: "formal" }));
    expect(await tone.json()).toEqual({ reminderTone: "formal" });
    expect(service.setReminderTone).toHaveBeenCalledWith("user-1", "formal");
  });

  it("only accepts isDefault: true when updating a payment method", async () => {
    const response = await methodItem.PATCH(req("PATCH", { label: "Ganti" }), ctx);
    expect(response.status).toBe(400);
    expect(service.makeDefaultPaymentMethod).not.toHaveBeenCalled();
  });
});
