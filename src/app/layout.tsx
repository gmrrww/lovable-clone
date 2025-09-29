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
  title: "Q Neural Interface | Ghost in the Shell AI",
  description: "Enter the cyberpunk neural interface. Q combines advanced AI with Ghost in the Shell aesthetics to generate applications through terminal commands. Experience the future of development.",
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
    "q"
  ],
  authors: [{ name: "q" }],
  creator: "q",
  publisher: "q",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'https://q.app'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: "Q Neural Interface",
    description: "Enter the cyberpunk neural interface. Advanced AI with Ghost in the Shell aesthetics. Generate applications through terminal commands.",
    url: '/',
    siteName: 'q',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'q - AI App Generator',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Q Neural Interface",
    description: "Enter the cyberpunk neural interface. Advanced AI with Ghost in the Shell aesthetics. Generate applications through terminal commands.",
    images: ['/twitter-image.png'],
    creator: '@q',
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
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gits-dark text-gits-cyan`}
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
