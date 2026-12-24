"use client";

import { useCallback } from "react";
import { useToast } from "@/components/ui/toast";
import { copyText } from "@/lib/client/clipboard";

export function useCopyWithToast() {
  const toast = useToast();
  return useCallback(
    async (text: string, what: string) => {
      const copied = await copyText(text);
      if (copied) toast(`${what} disalin`);
      else toast(`${what} gagal disalin. Tekan lama teksnya untuk menyalin manual.`, "error");
    },
    [toast]
  );
}
