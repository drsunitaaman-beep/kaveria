import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import { PwaBootstrap } from "@/components/pwa/pwa-bootstrap";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "KAVERIA - Business, Simplified.",
    template: "%s · KAVERIA",
  },
  description:
    "KAVERIA is an all-in-one business management platform for retail shops, grocery stores, wholesalers and growing businesses: inventory, billing, customers, orders, reports and more.",
  applicationName: "KAVERIA Business",
  keywords: [
    "business management software",
    "retail POS",
    "inventory management",
    "billing software",
    "grocery store software",
    "SaaS India",
  ],
  authors: [{ name: "KAVERIA" }],
  openGraph: {
    type: "website",
    siteName: "KAVERIA",
    title: "KAVERIA - Business, Simplified.",
    description:
      "All-in-one business management for retail, grocery and wholesale businesses.",
  },
  twitter: {
    card: "summary_large_image",
    title: "KAVERIA - Business, Simplified.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#04060c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`}>
      <body className="min-h-dvh font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-electric-500 focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        {children}
        <PwaBootstrap />
      </body>
    </html>
  );
}
