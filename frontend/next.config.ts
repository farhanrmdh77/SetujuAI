import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

// Konfigurasi PWA
const withPWA = withPWAInit({
  dest: "public",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === "development", // Nonaktifkan di mode dev
});

// Konfigurasi bawaan Next.js
const nextConfig: NextConfig = {
  // Tambahkan baris ini untuk menghilangkan bentrok Turbopack vs Webpack
  turbopack: {},
};

export default withPWA(nextConfig);