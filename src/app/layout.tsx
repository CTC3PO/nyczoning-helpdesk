import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./print.css";
import "maplibre-gl/dist/maplibre-gl.css";
import { ZoningProvider } from "@/context/ZoningContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "ZR-Explore | NYC Zoning Navigator & 3D Building Simulator",
  description: "Demystify NYC's 4,000-page Zoning Resolution. Explore tax lots, simulate building envelopes with 3D massing, calculate FAR utilization, and consult the AI Scout assistant.",
  keywords: ["NYC Zoning", "Zoning Resolution", "FAR Calculator", "MapLibre 3D", "Urban Planning", "Building Massing", "Real Estate Tech", "NYC Planning"],
  authors: [{ name: "ZR-Explore Team" }],
  manifest: "/manifest.json",
  openGraph: {
    title: "ZR-Explore | NYC Zoning Navigator & 3D Building Simulator",
    description: "Interactive 3D building envelope simulation, FAR calculation, and AI zoning assistant for New York City.",
    url: "https://zr-explore.vercel.app",
    siteName: "ZR-Explore",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ZR-Explore | NYC Zoning Navigator",
    description: "Interactive 3D building envelope simulation and AI zoning expert for New York City.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ZR-Explore",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-slate-900">
        <ZoningProvider>
          {children}
        </ZoningProvider>
      </body>
    </html>
  );
}
