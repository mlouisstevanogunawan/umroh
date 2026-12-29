import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { SiteChrome } from "@/components/layout/site-chrome";
import { DialogProvider } from "@/components/shared/dialog-provider";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "UmrahQu — Cari, Bandingkan & Pesan Paket Umroh",
  description:
    "Temukan paket umroh terbaik dari travel terpercaya. Bandingkan fasilitas, harga, dan jadwal keberangkatan.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={plusJakarta.variable} suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased">
        <StoreProvider>
          <DialogProvider>
            <SiteChrome>{children}</SiteChrome>
          </DialogProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
