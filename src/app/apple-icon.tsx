import { ImageResponse } from "next/og";
import { OG_COLORS, OgMark } from "@/components/og/og-brand";

/*
 * PNG version of src/app/icon.svg for iOS home screens and for email clients, which do not show
 * SVG (the sign-in email links to this image as its logo). Prerendered at build.
 */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", background: OG_COLORS.canvas }}>
        <OgMark size={148} />
      </div>
    ),
    size
  );
}
