import type { NextConfig } from "next";

// Arbor Grove is its own app, served under /grove (a Next.js "zone"). Pages
// are handed to it by the proxy for people allowed in (src/proxy.ts); its
// scripts, styles and brand images are public and go straight to it.
const GROVE_URL = (process.env.GROVE_URL ?? "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    if (!GROVE_URL) return [];
    return [
      { source: "/grove/_next/:path+", destination: `${GROVE_URL}/grove/_next/:path+` },
      { source: "/grove/brand/:path+", destination: `${GROVE_URL}/grove/brand/:path+` },
    ];
  },
  async redirects() {
    return [
      // Aegle was renamed to Aevo — preserve old links and any indexed URLs.
      {
        source: "/aegle",
        destination: "/aevo",
        permanent: true,
      },
      {
        source: "/blog/aegle-beta-launch",
        destination: "/blog/aevo-beta-launch",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
