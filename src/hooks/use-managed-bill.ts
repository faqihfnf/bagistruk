"use client";

import { useCallback, useEffect, useState } from "react";
import { computeProgress, type ParticipantView } from "@/lib/bill-view";
import { isAbortError } from "@/lib/client/api";
import { fetchManagedBill } from "@/lib/client/endpoints";
import type { ManagedBillPayload } from "@/server/bills/service";

export type ManagedBillState =
  | { phase: "loading" }
  | { phase: "ready"; data: ManagedBillPayload; refreshError: unknown }
  | { phase: "error"; error: unknown };

/**
 * Loads the Host view (by token, or by the owner's session when there is none) and refetches whenever the tab becomes visible again, so claims that
 * friends made while the Host was in WhatsApp show up without a manual reload.
 */
export function useManagedBill(slug: string, token: string | null) {
  const [state, setState] = useState<ManagedBillState>({ phase: "loading" });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchManagedBill(slug, token, controller.signal).then(
      (data) => setState({ phase: "ready", data, refreshError: null }),
      (error: unknown) => {
        if (isAbortError(error)) return;
        // A failed background refresh keeps the data already on screen.
        setState((current) =>
          current.phase === "ready" ? { ...current, refreshError: error } : { phase: "error", error }
        );
      }
    );
    return () => controller.abort();
  }, [slug, token, reloadKey]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") setReloadKey((key) => key + 1);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const retry = useCallback(() => {
    setState((current) => (current.phase === "ready" ? current : { phase: "loading" }));
    setReloadKey((key) => key + 1);
  }, []);

  const patchParticipant = useCallback(
    (id: string, patch: Partial<Pick<ParticipantView, "status" | "paidAt">>) => {
      setState((current) => {
        if (current.phase !== "ready") return current;
        const participants = current.data.bill.participants.map((p) => (p.id === id ? { ...p, ...patch } : p));
        return {
          ...current,
          data: {
            ...current.data,
            bill: { ...current.data.bill, participants, progress: computeProgress(participants) },
          },
        };
      });
    },
    []
  );

  return { state, retry, patchParticipant };
}
