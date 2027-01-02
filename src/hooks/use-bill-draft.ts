"use client";

import { useCallback, useEffect, useReducer, useState } from "react";
import { draftReducer, emptyDraft, type BillDraft } from "@/lib/bill-draft";

export type HostStep = "upload" | "review" | "assign";

const STORAGE_KEY = "bagistruk:draft:v1";
const STEPS: HostStep[] = ["upload", "review", "assign"];

interface StoredDraft {
  step: HostStep;
  draft: BillDraft;
}

function readStoredDraft(): StoredDraft | null {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;
    if (!parsed.draft || !Array.isArray(parsed.draft.items) || !STEPS.includes(parsed.step as HostStep)) {
      return null;
    }
    const draft = { ...emptyDraft(), ...parsed.draft };
    // Drafts saved before the payer flag existed have no isHost at all.
    draft.participants = draft.participants.map((p) => ({ ...p, isHost: p.isHost === true }));
    return { step: parsed.step as HostStep, draft };
  } catch (error) {
    console.warn("Draf tagihan tersimpan tidak bisa dibaca, mulai dari awal.", error);
    return null;
  }
}

/**
 * Host draft that survives the tab being discarded while the host checks the group chat.
 * Must render browser-only (see HostFlow), because the initial state comes from sessionStorage.
 */
export function useBillDraft() {
  const [stored] = useState(readStoredDraft);
  const [persist, setPersist] = useState(true);
  const [draft, dispatch] = useReducer(draftReducer, stored?.draft ?? emptyDraft());
  const [step, setStep] = useState<HostStep>(stored?.step ?? "upload");

  useEffect(() => {
    if (!persist) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ step, draft } satisfies StoredDraft));
    } catch (error) {
      console.warn("Draf tagihan tidak bisa disimpan di browser ini.", error);
    }
  }, [step, draft, persist]);

  const reset = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    dispatch({ type: "replace", draft: emptyDraft() });
    setStep("upload");
  }, []);

  /** After publishing: forget the draft without re-rendering the steps back to the start. */
  const clearStored = useCallback(() => {
    setPersist(false);
    sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  return { draft, dispatch, step, setStep, reset, clearStored, restored: stored !== null };
}
