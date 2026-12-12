import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { GoogleAnalytics } from "@next/third-parties/google";
import { getOrganizationSchema, getWebsiteSchema } from "@/lib/schema";

// Poppins is the only brand typeface (brand guide 5.14).
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://arborapps.co"),
  verification: {
    google: "Glp10hFviQoJXfudbRS3Q5ajAmIKUQ_cnbusiGoei-k",
  },
  title: "Arbor — Eight complete apps, one for each part of your life",
  description:
    "Arbor is building eight standalone apps, each with its own AI guide, for different parts of life. Each one works on its own; join Arbor and they work together.",
  alternates: {
    canonical: "https://arborapps.co",
  },
  openGraph: {
    title: "Arbor — Eight complete apps, one for each part of your life",
    description:
      "Eight standalone apps, each with its own AI guide. Use one on its own, or join and they work together.",
    url: "https://arborapps.co",
    type: "website",
    images: [
      {
        url: "https://arborapps.co/og-image.png",
        width: 1200,
        height: 630,
        alt: "Arbor: live more of the life you choose",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Arbor — Eight complete apps, one for each part of your life",
    description:
      "Eight standalone apps, each with its own AI guide. Use one on its own, or join and they work together.",
    images: ["https://arborapps.co/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-GB"
      className={`${poppins.variable} theme-light h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getOrganizationSchema()),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getWebsiteSchema()),
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <Analytics />
        <SpeedInsights />
        <GoogleAnalytics gaId="G-K74WZKGYCY" />
      </body>
    </html>
  );
}
