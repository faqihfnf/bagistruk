import { ImageResponse } from "next/og";
import { OG_COLORS, OgBrand, ogMoney } from "@/components/og/og-brand";
import { formatRupiah } from "@/lib/money";
import { getPublicBill } from "@/server/bills/service";
import { MissingEnvError } from "@/server/env";
import { HttpError } from "@/server/http";
import { OG_SANS, loadOgFonts } from "@/server/og-fonts";

export const alt = "Ringkasan tagihan patungan BagiStruk";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
// Read from Neon on every request: an image prerendered before the database was reachable
// would otherwise be served as the preview forever.
export const dynamic = "force-dynamic";

interface PreviewContent {
  eyebrow: string;
  title: string;
  total: string | null;
  footnote: string;
}

const GENERIC: PreviewContent = {
  eyebrow: "Tagihan patungan",
  title: "Cek bagianmu di BagiStruk",
  total: null,
  footnote: "Rincian per orang, tanpa daftar akun",
};

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

async function loadContent(slug: string): Promise<PreviewContent> {
  try {
    const { bill } = await getPublicBill(slug);
    return {
      eyebrow: bill.merchantName ? truncate(bill.merchantName, 48) : "Tagihan patungan",
      title: truncate(bill.title, 56),
      total: formatRupiah(bill.totals.computed),
      footnote: `${bill.participants.length} orang. Ketuk untuk lihat bagianmu.`,
    };
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return GENERIC;
    if (error instanceof MissingEnvError) console.warn(`Pratinjau tagihan memakai versi umum: ${error.message}`);
    else console.error("Pratinjau tagihan memakai versi umum karena data gagal dimuat.", error);
    return GENERIC;
  }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [content, fonts] = await Promise.all([loadContent(slug), loadOgFonts()]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: 56,
          background: OG_COLORS.canvas,
          color: OG_COLORS.ink,
          fontFamily: OG_SANS,
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "48px 56px",
            background: OG_COLORS.surface,
            border: `6px solid ${OG_COLORS.ink}`,
            borderRadius: 28,
            boxShadow: `12px 12px 0 0 ${OG_COLORS.ink}`,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <OgBrand size={34} />
            <div style={{ display: "flex", fontSize: 30, fontWeight: 500, color: OG_COLORS.inkSoft, marginTop: 12 }}>{content.eyebrow}</div>
            <div style={{ display: "flex", fontSize: 64, fontWeight: 800, lineHeight: 1.1, letterSpacing: -2 }}>{content.title}</div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              borderTop: `4px dashed ${OG_COLORS.rule}`,
              paddingTop: 28,
            }}
          >
            <div style={{ display: "flex", fontSize: 30, fontWeight: 500, color: OG_COLORS.inkSoft }}>{content.footnote}</div>
            {content.total && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                <div style={{ display: "flex", fontSize: 26, fontWeight: 500, color: OG_COLORS.inkSoft }}>Total tagihan</div>
                <div style={{ ...ogMoney, display: "flex", fontSize: 72, letterSpacing: -2 }}>{content.total}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
