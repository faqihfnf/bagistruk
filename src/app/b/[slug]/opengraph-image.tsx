import { ImageResponse } from "next/og";
import { formatRupiah } from "@/lib/money";
import { getPublicBill } from "@/server/bills/service";
import { MissingEnvError } from "@/server/env";
import { HttpError } from "@/server/http";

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
  const content = await loadContent(slug);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: 56,
          background: "#FFFDF5",
          color: "#171717",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "48px 56px",
            background: "#FFFFFF",
            border: "6px solid #171717",
            borderRadius: 28,
            boxShadow: "12px 12px 0 0 #171717",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", fontSize: 34, fontWeight: 800 }}>
              BagiStruk<span style={{ color: "#FF6B35" }}>.</span>
            </div>
            <div style={{ display: "flex", fontSize: 30, color: "#525252", marginTop: 12 }}>{content.eyebrow}</div>
            <div style={{ display: "flex", fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>{content.title}</div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              borderTop: "4px dashed #A3A3A3",
              paddingTop: 28,
            }}
          >
            <div style={{ display: "flex", fontSize: 30, color: "#525252" }}>{content.footnote}</div>
            {content.total && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                <div style={{ display: "flex", fontSize: 26, color: "#525252" }}>Total tagihan</div>
                <div style={{ display: "flex", fontSize: 76, fontWeight: 800 }}>{content.total}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    ),
    size
  );
}
