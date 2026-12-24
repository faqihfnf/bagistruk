"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { authClient } from "@/lib/client/auth-client";
import { authErrorMessage } from "@/lib/login-errors";

export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const signOut = async () => {
    setBusy(true);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        toast(`Gagal keluar: ${authErrorMessage(error)}`, "error");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Sign out failed", error);
      toast("Gagal keluar. Periksa koneksi lalu coba lagi.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      size="sm"
      variant="muted"
      onClick={() => void signOut()}
      loading={busy}
      loadingLabel="Keluar..."
      className={className}
    >
      <LogOut aria-hidden="true" className="size-4" />
      Keluar
    </Button>
  );
}
