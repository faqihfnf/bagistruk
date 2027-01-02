"use client";

import { CircleAlert } from "lucide-react";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { cn } from "./cn";

type ToastTone = "neutral" | "error";

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

const ToastContext = createContext<((message: string, tone?: ToastTone) => void) | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback((message: string, tone: ToastTone = "neutral") => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), message, tone });
    timer.current = setTimeout(() => setToast(null), tone === "error" ? 5000 : 2500);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-50 mx-auto w-full max-w-110 px-4"
      >
        {toast && (
          <p
            key={toast.id}
            className={cn(
              "flex animate-toast-in items-center justify-center gap-2 rounded-xl border-2 border-ink px-3 py-2.5 text-center text-sm font-bold text-ink shadow-hard motion-reduce:animate-none",
              toast.tone === "error" ? "bg-unpaid" : "bg-surface"
            )}
          >
            {toast.tone === "error" ? (
              <CircleAlert aria-hidden="true" className="size-4 shrink-0" strokeWidth={2.5} />
            ) : (
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-cta" />
            )}
            <span>{toast.message}</span>
          </p>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast must be used inside <ToastProvider>.");
  return show;
}
