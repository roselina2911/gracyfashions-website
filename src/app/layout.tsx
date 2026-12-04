import type { Metadata } from "next";
import { Inter, Playfair_Display, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import Analytics from "@/components/Analytics";
import { siteUrl } from "@/lib/site";

const inter = Inter({
  subsets: ["latin"],
  variable: '--font-inter',
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: '--font-playfair',
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: '--font-cormorant',
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  // Google Search Console: paste the code from the "HTML tag" verification method
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  title: "GracyFashions - Graceful, Comfortable Sarees",
  description: "Premium-quality sarees at reasonable prices. Linen, Mul Cotton, Mysore Crepe, Jamdani, and Viscose sarees directly from manufacturers.",
  keywords: ["sarees", "linen sarees", "cotton sarees", "jamdani", "mysore crepe", "online sarees", "gracyfashions"],
  icons: {
    icon: '/images/GracyFashions_Brand_Logo.png',
    shortcut: '/images/GracyFashions_Brand_Logo.png',
    apple: '/images/GracyFashions_Brand_Logo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${playfair.variable} ${cormorant.variable} antialiased`}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
