import type { CSSProperties } from "react";
import { OG_MONO } from "@/server/og-fonts";

/* Colors from docs/design-tokens.md. ImageResponse has no Tailwind, so they are spelled out. */
export const OG_COLORS = {
  ink: "#171717",
  inkSoft: "#525252",
  canvas: "#FFFDF5",
  surface: "#FFFFFF",
  cta: "#FF6B35",
  rule: "#A3A3A3",
  paid: "#86EFAC",
  pending: "#FDE047",
  unpaid: "#FDA4AF",
  info: "#93C5FD",
} as const;

export const ogRow: CSSProperties = { display: "flex", alignItems: "center" };
export const ogMoney: CSSProperties = { fontFamily: OG_MONO, fontWeight: 700 };

const { ink, cta, canvas } = OG_COLORS;

/** The app mark from src/app/icon.svg, as an image source. */
const MARK_SVG = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 58 58"><rect x="6" y="6" width="52" height="52" rx="12" fill="${ink}"/><rect x="2" y="2" width="52" height="52" rx="12" fill="${cta}" stroke="${ink}" stroke-width="4"/><path d="M17 15h14c6 0 10 3 10 8 0 3-2 5-4 6 3 1 5 4 5 7 0 6-4 9-11 9H17z" fill="${canvas}" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/><circle cx="45" cy="43" r="4" fill="${ink}"/></svg>`
)}`;

/** The app mark alone, `size` px square. */
export function OgMark({ size }: { size: number }) {
  return <img src={MARK_SVG} width={size} height={size} alt="" />;
}

/** The logo (mark plus "BagiStruk." wordmark) for ImageResponse; `size` is the font size in px. */
export function OgBrand({ size }: { size: number }) {
  return (
    <div style={{ ...ogRow, gap: Math.round(size * 0.37), fontSize: size, fontWeight: 800, letterSpacing: -1 }}>
      <OgMark size={Math.round(size * 1.42)} />
      <span style={ogRow}>
        BagiStruk<span style={{ color: cta, marginLeft: -Math.round(size * 0.12) }}>.</span>
      </span>
    </div>
  );
}
