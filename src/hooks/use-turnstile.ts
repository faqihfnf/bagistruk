"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { loadTurnstile, type TurnstileApi, type TurnstileProblem } from "@/lib/client/turnstile";

/** How long a submit waits for a token before telling the visitor what is going on. */
const TOKEN_WAIT_MS = 60_000;

type Waiter = (token: string | null) => void;

export interface Turnstile {
  /** Where the widget is drawn. Attach it to an element that stays mounted with the form. */
  containerRef: RefObject<HTMLDivElement | null>;
  problem: TurnstileProblem | null;
  /**
   * The current token, or the next one once the challenge finishes. Null means there is none
   * to send: `problem` then says why, and the widget area shows it.
   */
  getToken: () => Promise<string | null>;
  /** Tokens are single-use; call after every request that sent one so a new one is fetched. */
  consume: () => void;
  /** Draws the widget again from scratch, reloading the script if that is what failed. */
  retry: () => void;
}

/**
 * Turnstile widget lifecycle for one form. The challenge runs as soon as the form shows, so
 * the token is usually ready before the visitor presses submit. With no site key it does nothing.
 */
export function useTurnstile(siteKey: string | null): Turnstile {
  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<TurnstileApi | null>(null);
  const widgetRef = useRef<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const problemRef = useRef<TurnstileProblem | null>(null);
  const waitersRef = useRef<Waiter[]>([]);
  const [problem, setProblem] = useState<TurnstileProblem | null>(null);
  const [attempt, setAttempt] = useState(0);

  const settleWaiters = useCallback((token: string | null) => {
    const waiters = waitersRef.current;
    waitersRef.current = [];
    for (const waiter of waiters) waiter(token);
  }, []);

  const receiveToken = useCallback(
    (token: string) => {
      tokenRef.current = token;
      problemRef.current = null;
      setProblem(null);
      settleWaiters(token);
    },
    [settleWaiters]
  );

  const report = useCallback(
    (next: TurnstileProblem) => {
      tokenRef.current = null;
      problemRef.current = next;
      setProblem(next);
      settleWaiters(null);
    },
    [settleWaiters]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!siteKey || !container) return;
    let active = true;

    loadTurnstile().then(
      (api) => {
        if (!active) return;
        apiRef.current = api;
        try {
          widgetRef.current =
            api.render(container, {
              sitekey: siteKey,
              theme: "light",
              language: "id",
              size: "flexible",
              callback: (token) => {
                if (active) receiveToken(token);
              },
              // Turnstile refreshes expired tokens and timed-out challenges by itself.
              "expired-callback": () => {
                tokenRef.current = null;
              },
              "timeout-callback": () => {
                tokenRef.current = null;
              },
              "error-callback": (code) => {
                console.warn(`Turnstile gagal (kode ${code}).`);
                if (active) report({ kind: "widget", code });
                // Handled here; Turnstile keeps retrying on its own every few seconds.
                return true;
              },
              "unsupported-callback": () => {
                if (active) report({ kind: "unsupported" });
              },
            }) ?? null;
        } catch (error) {
          console.error("Widget Turnstile gagal digambar.", error);
          report({ kind: "script" });
        }
      },
      (error: unknown) => {
        console.error("Turnstile gagal dimuat.", error);
        if (active) report({ kind: "script" });
      }
    );

    return () => {
      active = false;
      if (apiRef.current && widgetRef.current) apiRef.current.remove(widgetRef.current);
      widgetRef.current = null;
      tokenRef.current = null;
      settleWaiters(null);
    };
  }, [siteKey, attempt, receiveToken, report, settleWaiters]);

  const getToken = useCallback((): Promise<string | null> => {
    if (tokenRef.current) return Promise.resolve(tokenRef.current);
    if (problemRef.current) return Promise.resolve(null);
    return new Promise((resolve) => {
      const waiter: Waiter = (token) => {
        window.clearTimeout(timer);
        resolve(token);
      };
      const timer = window.setTimeout(() => report({ kind: "timeout" }), TOKEN_WAIT_MS);
      waitersRef.current.push(waiter);
    });
  }, [report]);

  const consume = useCallback(() => {
    tokenRef.current = null;
    if (apiRef.current && widgetRef.current) apiRef.current.reset(widgetRef.current);
  }, []);

  const retry = useCallback(() => {
    problemRef.current = null;
    setProblem(null);
    setAttempt((count) => count + 1);
  }, []);

  return { containerRef, problem, getToken, consume, retry };
}
