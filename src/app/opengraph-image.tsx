import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { statusBadgeLabel } from "@/components/bill/status-badge";
import { OG_COLORS, OgBrand, ogMoney, ogRow } from "@/components/og/og-brand";
import { PEOPLE, SAMPLE, SPLIT, finalStatus, shareOf } from "@/components/landing/hero-sample";
import type { PaymentStatus } from "@/lib/bill-view";
import { formatRupiah } from "@/lib/money";
import { PRODUCTION_ORIGIN } from "@/lib/site";
import { OG_SANS, loadOgFonts } from "@/server/og-fonts";

export const alt = "BagiStruk: foto struk, bagi pesanan, kirim link tagihan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
// Rendered on request: the brand fonts come from the static assets, which a build has no server for.
export const dynamic = "force-dynamic";

const { ink: INK, inkSoft: INK_SOFT, canvas: CANVAS, cta: CTA, rule: RULE } = OG_COLORS;
const STATUS_FILL: Record<PaymentStatus, string> = { PAID: OG_COLORS.paid, PENDING: OG_COLORS.pending, UNPAID: OG_COLORS.unpaid };
const row = ogRow;
const money = ogMoney;

function Underlined({ children }: { children: ReactNode }) {
  return <span style={{ display: "flex", borderBottom: `8px solid ${CTA}`, paddingBottom: 2 }}>{children}</span>;
}

function Dashed() {
  return <div style={{ display: "flex", borderTop: `3px dashed ${RULE}`, margin: "14px 0" }} />;
}

function Headline() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 64, fontWeight: 800, lineHeight: 1.1, letterSpacing: -2 }}>
      <div style={row}>
        Foto
        <span
          style={{
            display: "flex",
            marginLeft: 20,
            padding: "0 16px 4px",
            background: CTA,
            border: `4px solid ${INK}`,
            borderRadius: 18,
            boxShadow: `6px 6px 0 0 ${INK}`,
            transform: "rotate(-2deg)",
          }}
        >
          struk
        </span>
        ,
      </div>
      <div style={row}>
        bagi<span style={{ width: 18 }} />
        <Underlined>pesanan</Underlined>,
      </div>
      <div style={row}>
        kirim<span style={{ width: 18 }} />
        <Underlined>link tagihan</Underlined>.
      </div>
    </div>
  );
}

function Receipt() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 380,
        padding: "24px 26px",
        background: OG_COLORS.surface,
        border: `4px solid ${INK}`,
        borderRadius: 20,
        boxShadow: `10px 10px 0 0 ${INK}`,
        transform: "rotate(2deg)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "center", fontSize: 22, fontWeight: 800 }}>{SAMPLE.merchant}</div>
      <div style={{ display: "flex", justifyContent: "center", fontSize: 15, color: INK_SOFT, marginTop: 4 }}>{SAMPLE.meta}</div>
      <Dashed />
      <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 17 }}>
        {SAMPLE.items.map((item) => (
          <div key={item.id} style={{ ...row, justifyContent: "space-between" }}>
            <span>{item.qty > 1 ? `${item.qty}× ${item.name}` : item.name}</span>
            <span style={money}>{formatRupiah(item.lineTotal)}</span>
          </div>
        ))}
      </div>
      <Dashed />
      <div style={{ ...row, justifyContent: "space-between", fontSize: 20, fontWeight: 800 }}>
        <span>TOTAL</span>
        <span style={{ ...money, fontSize: 22 }}>{formatRupiah(SPLIT.computedGrandTotal)}</span>
      </div>
      <div style={{ display: "flex", marginTop: 18, marginBottom: 10, fontSize: 13, fontWeight: 800, letterSpacing: 1, color: INK_SOFT }}>
        BAGIAN MASING-MASING
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {PEOPLE.map((person) => {
          const status = finalStatus(person);
          return (
            <div key={person.id} style={{ ...row, gap: 10, fontSize: 18 }}>
              <span
                style={{
                  ...row,
                  justifyContent: "center",
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  border: `2px solid ${INK}`,
                  background: person.color,
                  fontSize: 15,
                  fontWeight: 800,
                }}
              >
                {person.name[0]}
              </span>
              <span style={{ fontWeight: 800 }}>{person.name}</span>
              <span style={{ flex: 1 }} />
              <span style={money}>{formatRupiah(shareOf(person.id))}</span>
              <span style={{ display: "flex", justifyContent: "flex-end", width: 104 }}>
                <span
                  style={{
                    display: "flex",
                    padding: "4px 7px",
                    border: `2px solid ${INK}`,
                    borderRadius: 6,
                    background: person.host ? OG_COLORS.info : STATUS_FILL[status],
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  {statusBadgeLabel(status, person.host)}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The share preview for the landing page and every page without its own image. */
export default async function Image() {
  const fonts = await loadOgFonts();
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "52px 72px 52px 64px",
          background: CANVAS,
          color: INK,
          fontFamily: OG_SANS,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
          <OgBrand size={38} />
          <Headline />
          <div style={{ ...row, gap: 14, fontSize: 24, fontWeight: 500, color: INK_SOFT }}>
            <span>Gratis, tanpa potongan admin</span>
            <span>·</span>
            <span style={{ fontWeight: 800, color: INK }}>{new URL(PRODUCTION_ORIGIN).host}</span>
          </div>
        </div>
        <Receipt />
      </div>
    ),
    { ...size, fonts }
  );
}
