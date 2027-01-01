import { describe, expect, it } from "vitest";
import { BILL_TTL_DAYS } from "@/server/bills/service";
import { PRIVACY_POLICY, TERMS_OF_SERVICE, type LegalDocument } from "./content";

function allText(document: LegalDocument): string {
  const blocks = document.sections.flatMap((section) =>
    section.blocks.flatMap((block) => (typeof block === "string" ? [block] : block.list))
  );
  return [...document.summary, ...blocks].join("\n");
}

describe("legal pages", () => {
  it("states the same retention period the app enforces", () => {
    // The R2 lifecycle rule is set to the same number in BESOK_PAGI.md.
    const text = allText(PRIVACY_POLICY);
    const periods = [...text.matchAll(/(\d+) hari/g)].map((match) => Number(match[1]));
    expect(periods.length).toBeGreaterThan(0);
    expect(new Set(periods)).toEqual(new Set([BILL_TTL_DAYS]));
  });

  it("gives every section a unique anchor", () => {
    for (const document of [PRIVACY_POLICY, TERMS_OF_SERVICE]) {
      const ids = document.sections.map((section) => section.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
