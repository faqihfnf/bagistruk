const groupFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** 42000 → "42.000" (always rounds to whole Rupiah). */
export function formatThousands(amount: number): string {
  return groupFormatter.format(Math.round(Math.abs(amount)));
}

/** 42000 → "Rp42.000", -5000 → "-Rp5.000". */
export function formatRupiah(amount: number): string {
  const sign = Math.round(amount) < 0 ? "-" : "";
  return `${sign}Rp${formatThousands(amount)}`;
}

/** "Rp 42.000" / "42,000" / "42000" → 42000; anything without digits → 0. */
export function parseRupiahInput(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  if (digits === "") return 0;
  return Math.min(Number.parseInt(digits.slice(0, 12), 10), 999_999_999_999);
}

/** Account numbers are copied without spaces or dashes so banking apps accept the paste. */
export function digitsOnly(raw: string): string {
  return raw.replace(/\D/g, "");
}
