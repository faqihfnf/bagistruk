import { Button } from "@/components/ui/button";
import { Money } from "@/components/ui/money";
import { Notice } from "@/components/ui/notice";

interface MismatchBannerProps {
  computedTotal: number;
  receiptGrandTotal: number;
  onShowReceipt?: () => void;
}

/** Deterministic check: items + fees - discounts must equal the total printed on the receipt. */
export function MismatchBanner({ computedTotal, receiptGrandTotal, onShowReceipt }: MismatchBannerProps) {
  if (receiptGrandTotal <= 0) return null;

  const difference = computedTotal - receiptGrandTotal;
  if (difference === 0) {
    return (
      <p role="status" className="rounded-xl border-2 border-ink bg-paid px-3 py-2 text-sm font-bold">
        Cocok dengan total struk <Money value={receiptGrandTotal} />.
      </p>
    );
  }

  return (
    <Notice
      tone="warning"
      title={
        <>
          Selisih <Money value={Math.abs(difference)} /> dari total struk
        </>
      }
      action={
        onShowReceipt && (
          <Button size="sm" variant="dark" onClick={onShowReceipt}>
            Cocokkan dengan struk asli
          </Button>
        )
      }
    >
      Total hitung <Money value={computedTotal} className="font-bold" /> {difference > 0 ? "lebih besar" : "lebih kecil"}{" "}
      dari total di struk <Money value={receiptGrandTotal} className="font-bold" />. Cek baris bertanda kuning, biaya,
      dan diskon di bawah.
    </Notice>
  );
}
