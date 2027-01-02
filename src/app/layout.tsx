import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
import { PRODUCTION_ORIGIN } from "@/lib/site";
import { getConfiguredAppUrl } from "@/server/env";
import "./globals.css";

// Plus Jakarta Sans is drawn by a Jakarta type foundry and reads well at small UI sizes;
// JetBrains Mono keeps Rupiah figures aligned like a printed receipt.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-jetbrains",
  display: "swap",
});

const SITE_TITLE = "BagiStruk: patungan dari foto struk";
const SITE_DESCRIPTION =
  "Foto struk restoran atau screenshot GoFood, GrabFood, ShopeeFood, bagi per menu ke teman, lalu kirim link tagihan lewat WhatsApp.";

/**
 * Share previews: src/app/opengraph-image.tsx is the picture for every page without its own
 * (bill pages draw theirs). metadataBase makes its URL absolute, which WhatsApp requires.
 */
export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(getConfiguredAppUrl() ?? PRODUCTION_ORIGIN),
    title: {
      default: SITE_TITLE,
      template: "%s · BagiStruk",
    },
    description: SITE_DESCRIPTION,
    applicationName: "BagiStruk",
    openGraph: { type: "website", siteName: "BagiStruk", locale: "id_ID", title: SITE_TITLE, description: SITE_DESCRIPTION },
    twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFFDF5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} ${jetbrains.variable} antialiased`}>
      <body className="min-h-dvh">
        {/* Every page is responsive: the dashboard shell or PageFrame sets the column width. */}
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
