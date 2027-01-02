"use client";

import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useThemePreference } from "@/hooks/use-theme-preference";
import type { ThemePreference } from "@/lib/theme";

const OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: "system", label: "Otomatis" },
  { value: "light", label: "Terang" },
  { value: "dark", label: "Gelap" },
];

export function ThemeSetting() {
  const [preference, setPreference] = useThemePreference();
  const toast = useToast();

  const change = (next: ThemePreference) => {
    if (!setPreference(next)) {
      toast("Tema berganti, tapi browser ini tidak mengizinkan pilihan disimpan. Tema kembali saat halaman dibuka lagi.", "error");
    }
  };

  return (
    <Card className="space-y-3 p-4">
      <div>
        <h2 className="text-sm font-extrabold">Tampilan</h2>
        <p className="text-xs text-ink-soft">
          Otomatis mengikuti pengaturan terang/gelap di HP atau laptopmu. Pilihan ini hanya berlaku di perangkat ini.
        </p>
      </div>
      <SegmentedControl legend="Tema" hideLegend value={preference} options={OPTIONS} onChange={change} />
    </Card>
  );
}
