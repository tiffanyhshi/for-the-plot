import type { Metadata } from "next";
import { Inter, Crimson_Pro } from "next/font/google";
import { Providers } from "@/lib/providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

const crimsonPro = Crimson_Pro({
  subsets: ["latin"],
  variable: "--font-crimson",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "2026 Bingo",
  description: "Track your 2026 goals with friends. Turn your year into a game!",
  verification: {
    google: "2sUmwalgJQiV7IlJXgBq9l3VQOQ9MBWL7iAmfzZI9Dk",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "2026 Bingo",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "2026 Bingo 🎯",
    description: "Turn your year into a game! Track 25 goals with friends and celebrate every win.",
    url: "https://for-the-plot.onrender.com",
    siteName: "2026 Bingo",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "2026 Bingo - Track your goals with friends",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "2026 Bingo 🎯",
    description: "Turn your year into a game! Track 25 goals with friends.",
    images: ["/og-image.png"],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${crimsonPro.variable}`}>
      <body className={`${inter.className} min-h-screen`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
