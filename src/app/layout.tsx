import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
import { THEME_SCRIPT } from "@/lib/theme";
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

export const metadata: Metadata = {
  title: {
    default: "BagiStruk: patungan dari foto struk",
    template: "%s · BagiStruk",
  },
  description: "Foto struk restoran atau screenshot GoFood, GrabFood, ShopeeFood, bagi per menu ke teman, lalu kirim link tagihan lewat WhatsApp.",
  applicationName: "BagiStruk",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Browser chrome follows the system setting; a manual choice in Pengaturan only changes the page.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFDF5" },
    { media: "(prefers-color-scheme: dark)", color: "#161513" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme is set by THEME_SCRIPT before React hydrates, hence suppressHydrationWarning.
    <html lang="id" className={`${jakarta.variable} ${jetbrains.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        {/* Every page is responsive: the dashboard shell or PageFrame sets the column width. */}
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
