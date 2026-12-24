"use client";

import { use, useCallback, useState } from "react";
import { browser } from "react-dom";
import { AppHeader } from "@/components/layout/app-header";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { useBillDraft, type HostStep } from "@/hooks/use-bill-draft";
import { useReceiptScan, type ReceiptPreview, type ScanResult } from "@/hooks/use-receipt-scan";
import { ReviewStep } from "./review-step";
import { UploadStep } from "./upload-step";

const STEP_NUMBER: Record<HostStep, number> = { upload: 1, review: 2, assign: 3 };

function StepChip({ step }: { step: HostStep }) {
  return (
    <span className="shrink-0 whitespace-nowrap rounded-md border-2 border-ink bg-muted px-2 py-0.5 font-mono text-[11px] font-bold">
      Langkah {STEP_NUMBER[step]}/3
    </span>
  );
}

export function HostFlow() {
  use(browser("Draf tagihan Host disimpan di sessionStorage browser."));

  const { draft, dispatch, step, setStep, reset } = useBillDraft();
  const [preview, setPreview] = useState<ReceiptPreview | null>(null);
  const [uploadWarning, setUploadWarning] = useState<string | null>(null);

  const goTo = useCallback(
    (next: HostStep) => {
      setStep(next);
      window.scrollTo({ top: 0 });
    },
    [setStep]
  );

  const handleScanDone = useCallback(
    (result: ScanResult) => {
      dispatch({ type: "loadScan", receipt: result.receipt, receiptImageKey: result.imageKey });
      setPreview(result.preview);
      setUploadWarning(result.uploadError);
      goTo("review");
    },
    [dispatch, goTo]
  );

  const scan = useReceiptScan(handleScanDone);

  const startOver = () => {
    reset();
    setPreview(null);
    setUploadWarning(null);
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      <AppHeader aside={<StepChip step={step} />} />
      {step === "upload" && (
        <UploadStep
          title={draft.title}
          onTitleChange={(value) => dispatch({ type: "setField", field: "title", value })}
          scan={scan}
          onManual={() => {
            dispatch({ type: "loadScan", receipt: null, receiptImageKey: null });
            goTo("review");
          }}
        />
      )}
      {step === "review" && (
        <ReviewStep
          draft={draft}
          dispatch={dispatch}
          preview={preview}
          uploadWarning={uploadWarning}
          onBack={startOver}
          onNext={() => goTo("assign")}
        />
      )}
      {step === "assign" && (
        // TODO(PR 6): replace with the Tap Orang -> Tap Menu assignment screen.
        <main className="flex-1 space-y-4 px-4 py-5">
          <Notice tone="info" title="Segera hadir: pembagian menu ke teman">
            Layar ini sedang dibangun. Data struk yang sudah dicek tetap tersimpan di browser.
          </Notice>
          <Button block onClick={() => goTo("review")}>
            Kembali ke koreksi struk
          </Button>
        </main>
      )}
    </>
  );
}

export function HostFlowFallback() {
  return (
    <>
      <AppHeader />
      <main className="flex-1 space-y-3 px-4 py-5" aria-busy="true">
        <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.02em]">Bagi tagihan dari foto struk</h1>
        <p className="text-sm text-ink-soft">Menyiapkan halaman...</p>
      </main>
    </>
  );
}
