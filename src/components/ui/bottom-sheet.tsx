"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "./button";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/**
 * Native <dialog>: focus trap, Escape to close, and inert background come from the browser.
 * Content mounts only while open, so a closed sheet never downloads the images inside it.
 */
export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[92dvh] w-full max-w-[440px] overflow-hidden rounded-t-2xl border-2 border-b-0 border-ink bg-canvas p-0 text-ink backdrop:bg-ink/50"
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b-2 border-ink px-4 py-3">
          <h2 id={titleId} className="text-base font-extrabold">
            {title}
          </h2>
          <Button size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-4">{open ? children : null}</div>
      </div>
    </dialog>
  );
}
