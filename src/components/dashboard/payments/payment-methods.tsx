"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { MAX_PAYMENT_METHODS, type SavedPaymentMethod } from "@/lib/saved-presets";
import { PageHeader } from "../page-header";
import { PaymentMethodCard } from "./payment-method-card";
import { PaymentMethodForm } from "./payment-method-form";

export function PaymentMethods({ methods }: { methods: SavedPaymentMethod[] }) {
  const router = useRouter();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const full = methods.length >= MAX_PAYMENT_METHODS;

  const changed = (message: string) => {
    toast(message);
    router.refresh();
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Rekening & QRIS"
        description="Rekening utama otomatis terisi setiap kali kamu membuat tagihan baru. Yang lain tinggal dipilih."
        action={
          !adding && (
            <Button variant="primary" disabled={full} onClick={() => setAdding(true)}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={3} />
              Tambah rekening atau QRIS
            </Button>
          )
        }
      />

      {full && !adding && (
        <p className="text-xs font-bold text-ink-soft">
          Sudah {MAX_PAYMENT_METHODS} tersimpan. Hapus yang tidak dipakai untuk menambah yang baru.
        </p>
      )}

      {adding && (
        <PaymentMethodForm
          isFirst={methods.length === 0}
          onCancel={() => setAdding(false)}
          onSaved={(method) => {
            setAdding(false);
            changed(method.isDefault ? `${method.label} disimpan sebagai rekening utama` : `${method.label} disimpan`);
          }}
        />
      )}

      {methods.length === 0 && !adding ? (
        <Card className="space-y-2 p-6 text-center">
          <h2 className="text-base font-extrabold">Belum ada rekening tersimpan</h2>
          <p className="mx-auto max-w-sm text-sm text-ink-soft">
            Simpan rekening bank, e-wallet, atau QRIS sekali saja. Langkah 3 akan mengisinya otomatis.
          </p>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {methods.map((method) => (
            <PaymentMethodCard key={method.id} method={method} onChanged={changed} />
          ))}
        </div>
      )}
    </div>
  );
}
