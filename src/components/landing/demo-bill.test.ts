import { describe, expect, it } from "vitest";
import { summarizeDraft } from "@/lib/bill-draft";
import { demoDraft, demoFriendView } from "./demo-bill";

describe("landing example bill", () => {
  it("adds up exactly, with every item assigned", () => {
    const summary = summarizeDraft(demoDraft());
    expect(summary.unassignedItemIds).toEqual([]);
    expect(summary.participantsTotalSum).toBe(summary.computedGrandTotal);
  });

  it("shows friends the same share as the demo and the reminder", () => {
    const fromDemo = summarizeDraft(demoDraft()).participants.find((p) => p.participantId === "rika");
    const { participant, total } = demoFriendView("rika");
    expect(participant.finalTotal).toBe(fromDemo?.finalTotal);
    expect(total).toBe(summarizeDraft(demoDraft()).computedGrandTotal);
    expect(participant.lines.reduce((sum, line) => sum + line.amount, 0)).toBe(participant.itemSubtotal);
  });

  it("hands out a fresh copy, so the demo's edits never leak into the next visit", () => {
    const first = demoDraft();
    first.assignments.ayam.push("rika");
    expect(demoDraft().assignments.ayam).toEqual(["kamu"]);
  });
});
