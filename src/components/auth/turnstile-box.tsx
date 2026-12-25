"use client";

import { RotateCw } from "lucide-react";
import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { turnstileProblemMessage, type TurnstileProblem } from "@/lib/client/turnstile";

interface TurnstileBoxProps {
  containerRef: RefObject<HTMLDivElement | null>;
  problem: TurnstileProblem | null;
  onRetry: () => void;
  googleAvailable: boolean;
}

/** Cloudflare draws its widget here; problems show below it with a way to start over. */
export function TurnstileBox({ containerRef, problem, onRetry, googleAvailable }: TurnstileBoxProps) {
  return (
    <div className="space-y-2">
      {/* The widget is 65px tall; holding that space keeps the submit button from jumping. */}
      <div ref={containerRef} className={problem?.kind === "script" ? undefined : "min-h-[65px]"} />
      {problem && (
        <Notice
          tone="error"
          title="Verifikasi keamanan belum berhasil"
          action={
            <Button size="sm" variant="muted" onClick={onRetry}>
              <RotateCw aria-hidden="true" className="size-4" />
              Coba lagi
            </Button>
          }
        >
          {turnstileProblemMessage(problem, googleAvailable)}
        </Notice>
      )}
    </div>
  );
}
