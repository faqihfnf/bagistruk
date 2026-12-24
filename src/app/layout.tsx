import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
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
  description:
    "Foto struk restoran atau screenshot GoFood, GrabFood, ShopeeFood, bagi per menu ke teman, lalu kirim link tagihan lewat WhatsApp.",
  applicationName: "BagiStruk",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFFDF5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} ${jetbrains.variable} antialiased`}>
      <body className="min-h-dvh">
        <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col bg-canvas md:border-x-2 md:border-ink">
          <ToastProvider>{children}</ToastProvider>
        </div>
      </body>
    </html>
  );
}
