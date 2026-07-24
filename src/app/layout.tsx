import type { Metadata, Viewport } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { Nav } from "@/components/nav";
import { getCurrentOwner } from "@/lib/actions/auth";
import { BOAT_NAME } from "@/lib/config";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display-loaded",
  weight: ["500", "700"],
});

const body = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-body-loaded",
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "http://localhost:3000"),
  ),
  title: {
    default: BOAT_NAME,
    template: `%s · ${BOAT_NAME}`,
  },
  description:
    "Calendar, Duck Dodge themes, guest signup, and co-owner logistics for Lionstar.",
  applicationName: BOAT_NAME,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: BOAT_NAME,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: BOAT_NAME,
    description:
      "Calendar, Duck Dodge themes, guest signup, and co-owner logistics for Lionstar.",
    siteName: BOAT_NAME,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: BOAT_NAME,
    description:
      "Calendar, Duck Dodge themes, guest signup, and co-owner logistics for Lionstar.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1f33",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const owner = await getCurrentOwner();

  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Nav ownerName={owner?.name ?? null} />
        <main className="page">{children}</main>
      </body>
    </html>
  );
}
