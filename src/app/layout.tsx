import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "smxth - AI App Generator | Generate Apps with AI",
  description: "Transform your ideas into working applications using AI. smxth combines artificial intelligence with retro 8-bit aesthetics to generate custom apps, games, and websites from simple text prompts. No coding required.",
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  keywords: [
    "AI app generator",
    "artificial intelligence",
    "app builder",
    "no-code",
    "8-bit",
    "retro",
    "web applications",
    "game development",
    "AI tools",
    "automated coding",
    "smxth"
  ],
  authors: [{ name: "smxth" }],
  creator: "smxth",
  publisher: "smxth",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'https://smxth.app'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: "smxth - AI App Generator",
    description: "Transform your ideas into working applications using AI. Generate custom apps, games, and websites from simple text prompts with retro 8-bit aesthetics.",
    url: '/',
    siteName: 'smxth',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'smxth - AI App Generator',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "smxth - AI App Generator",
    description: "Transform your ideas into working applications using AI. Generate custom apps, games, and websites from simple text prompts.",
    images: ['/twitter-image.png'],
    creator: '@smxth',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.GOOGLE_VERIFICATION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
