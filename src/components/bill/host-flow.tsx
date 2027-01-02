"use client";

import { use, useCallback, useState } from "react";
import { browser } from "react-dom";
import { useBillDraft, type HostStep } from "@/hooks/use-bill-draft";
import { useReceiptScan, type ReceiptPreview, type ScanResult } from "@/hooks/use-receipt-scan";
import { createDraftId } from "@/lib/bill-draft";
import { managePath, rememberHostToken } from "@/lib/client/host-tokens";
import { isPaymentEmpty, paymentPatchFor, type ScanSetup } from "@/lib/saved-presets";
import { AssignStep } from "./assign-step";
import { ReviewStep } from "./review-step";
import { StepHeader } from "./step-header";
import { UploadStep, type QuotaLeft } from "./upload-step";

interface HostFlowProps {
  /** Saved presets and scan quota, or null when they could not be loaded (see setupError). */
  setup: ScanSetup | null;
  setupError: string | null;
  /** The account's first name, added as the paying participant; null when the account has no name. */
  hostName: string | null;
}

export function HostFlow({ setup, setupError, hostName }: HostFlowProps) {
  use(browser("Draf tagihan Host disimpan di sessionStorage browser."));

  const { draft, dispatch, step, setStep, reset, clearStored } = useBillDraft();
  const [preview, setPreview] = useState<ReceiptPreview | null>(null);
  const [uploadWarning, setUploadWarning] = useState<string | null>(null);
  // Counted here as well, so the "scans left" line stays right without reloading the page.
  const [scansUsed, setScansUsed] = useState(setup?.quota.used ?? 0);

  const goTo = useCallback(
    (next: HostStep) => {
      setStep(next);
      window.scrollTo({ top: 0 });
    },
    [setStep]
  );

  const host = useCallback(() => (hostName ? { id: createDraftId(), name: hostName } : null), [hostName]);

  const handleScanDone = useCallback(
    (result: ScanResult) => {
      dispatch({ type: "loadScan", receipt: result.receipt, receiptImageKey: result.imageKey, host: host() });
      if (result.receipt) setScansUsed((used) => used + 1);
      setPreview(result.preview);
      setUploadWarning(result.uploadError);
      goTo("review");
    },
    [dispatch, goTo, host]
  );

  const scan = useReceiptScan(handleScanDone);
  const quota: QuotaLeft | null = setup && {
    left: scan.quotaExceeded ? 0 : Math.max(0, setup.quota.limit - scansUsed),
    limit: setup.quota.limit,
    resetAt: setup.quota.resetAt,
  };

  // The default saved method fills step 3, but never over anything the host already typed.
  const enterAssign = () => {
    const preferred = setup?.presets.payments.find((method) => method.isDefault);
    if (preferred && isPaymentEmpty(draft.payment)) {
      dispatch({ type: "setPayment", patch: paymentPatchFor(preferred) });
    }
    goTo("assign");
  };

  const startOver = () => {
    reset();
    setPreview(null);
    setUploadWarning(null);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="space-y-5">
      <StepHeader step={step} />
      {step === "upload" && (
        <UploadStep
          title={draft.title}
          onTitleChange={(value) => dispatch({ type: "setField", field: "title", value })}
          scan={scan}
          quota={quota}
          onManual={() => {
            dispatch({ type: "loadScan", receipt: null, receiptImageKey: null, host: host() });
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
          onNext={enterAssign}
        />
      )}
      {step === "assign" && (
        <AssignStep
          draft={draft}
          dispatch={dispatch}
          presets={setup?.presets ?? null}
          presetsError={setupError}
          onBack={() => goTo("review")}
          onPublished={(slug, hostToken) => {
            rememberHostToken(slug, hostToken);
            clearStored();
            // Full load, so the manage page reads its #t= token from a settled URL.
            window.location.assign(managePath(slug, hostToken));
          }}
        />
      )}
    </div>
  );
}

export function HostFlowFallback() {
  return (
    <div className="space-y-5" aria-busy="true">
      <StepHeader step="upload" />
      <div className="space-y-3">
        <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.02em]">Bagi tagihan dari foto struk</h1>
        <p className="text-sm text-ink-soft">Menyiapkan halaman...</p>
      </div>
    </div>
  );
}
