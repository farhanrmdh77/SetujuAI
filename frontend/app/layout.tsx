import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// =========================================
// KONFIGURASI VIEWPORT UNTUK PWA
// =========================================
export const viewport: Viewport = {
  themeColor: "#EE4D2D", // Warna Brand Red ala Shopee untuk header browser HP
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

// =========================================
// KONFIGURASI METADATA & MANIFEST PWA
// =========================================
export const metadata: Metadata = {
  title: "SetujuAI - Analisis Produk",
  description: "Platform AI terintegrasi untuk pengenalan produk, analisis branding, dan evaluasi kualitas untuk UMKM.",
  manifest: "/manifest.json", // Menghubungkan ke file PWA
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id" // Diubah menjadi 'id' untuk Bahasa Indonesia
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}