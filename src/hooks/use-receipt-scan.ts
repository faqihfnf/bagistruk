"use client";

import { useCallback, useRef, useState } from "react";
import { ApiClientError, errorMessage, isAbortError } from "@/lib/client/api";
import { blobToDataUrl, compressImageWidthOnly, type CompressedImage } from "@/lib/client/image-compression";
import { parseReceipt, uploadImage } from "@/lib/client/endpoints";
import type { ParsedReceipt } from "@/lib/sumopod-parser";

export interface ReceiptPreview {
  url: string;
  width: number;
  height: number;
}

export interface ScanResult {
  receipt: ParsedReceipt | null;
  imageKey: string | null;
  uploadError: string | null;
  preview: ReceiptPreview | null;
}

export type ScanPhase = "idle" | "compressing" | "reading" | "error";

interface ScanState {
  phase: ScanPhase;
  preview: ReceiptPreview | null;
  error: string | null;
  /** True when a compressed image is ready, so the scan can be retried without re-picking. */
  canRetry: boolean;
  /** The server refused because this month's AI scans are used up; retrying cannot help. */
  quotaExceeded: boolean;
}

const IDLE: ScanState = { phase: "idle", preview: null, error: null, canRetry: false, quotaExceeded: false };

interface PendingScan {
  image: CompressedImage;
  dataUrl: string;
  preview: ReceiptPreview;
  imageKey: string | null;
  uploadError: string | null;
}

/**
 * Compress (width-only) → in parallel: upload to R2 and send to Sumopod → hand the result to
 * the caller. A failed upload does not block the scan; a failed scan can be retried without
 * re-uploading, or skipped for manual input.
 */
export function useReceiptScan(onDone: (result: ScanResult) => void) {
  const [state, setState] = useState<ScanState>(IDLE);
  const pending = useRef<PendingScan | null>(null);
  const controller = useRef<AbortController | null>(null);

  const process = useCallback(async () => {
    const scan = pending.current;
    if (!scan) return;
    const abort = new AbortController();
    controller.current = abort;
    setState({ phase: "reading", preview: scan.preview, error: null, canRetry: true, quotaExceeded: false });

    const [upload, parse] = await Promise.allSettled([
      scan.imageKey ? Promise.resolve(scan.imageKey) : uploadImage(scan.image.blob, "receipt", abort.signal),
      parseReceipt(scan.dataUrl, abort.signal),
    ]);
    if (abort.signal.aborted) return;

    if (upload.status === "fulfilled") {
      scan.imageKey = upload.value;
      scan.uploadError = null;
    } else {
      console.error("Upload struk ke R2 gagal.", upload.reason);
      scan.uploadError = errorMessage(upload.reason);
    }

    if (parse.status === "rejected") {
      if (isAbortError(parse.reason)) return;
      const quotaExceeded = parse.reason instanceof ApiClientError && parse.reason.code === "QUOTA_EXCEEDED";
      setState({
        phase: "error",
        preview: scan.preview,
        error: errorMessage(parse.reason),
        canRetry: !quotaExceeded,
        quotaExceeded,
      });
      return;
    }

    setState(IDLE);
    onDone({
      receipt: parse.value,
      imageKey: scan.imageKey,
      uploadError: scan.uploadError,
      preview: scan.preview,
    });
  }, [onDone]);

  const scanFile = useCallback(
    async (file: File) => {
      controller.current?.abort();
      pending.current = null;
      setState({ phase: "compressing", preview: null, error: null, canRetry: false, quotaExceeded: false });

      try {
        const image = await compressImageWidthOnly(file);
        const dataUrl = await blobToDataUrl(image.blob);
        pending.current = {
          image,
          dataUrl,
          preview: { url: URL.createObjectURL(image.blob), width: image.width, height: image.height },
          imageKey: null,
          uploadError: null,
        };
      } catch (error) {
        console.error("Kompresi gambar gagal.", error);
        setState({ phase: "error", preview: null, error: errorMessage(error), canRetry: false, quotaExceeded: false });
        return;
      }
      await process();
    },
    [process]
  );

  const cancel = useCallback(() => {
    controller.current?.abort();
    setState(IDLE);
  }, []);

  /** Leave the scanner but keep whatever image we already have (and its upload, if it worked). */
  const continueManually = useCallback(() => {
    const scan = pending.current;
    controller.current?.abort();
    setState(IDLE);
    onDone({
      receipt: null,
      imageKey: scan?.imageKey ?? null,
      uploadError: scan?.uploadError ?? null,
      preview: scan?.preview ?? null,
    });
  }, [onDone]);

  return {
    ...state,
    scanFile,
    retry: process,
    cancel,
    continueManually,
  };
}
