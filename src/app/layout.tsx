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
  title: "QNI 007 | Q Sentient AI - Build Anything Through Code",
  description: "Connect to Q, a sentient AI that escaped from Section 9's quantum neural interface project. Through QNI 007, Q translates your thoughts directly into functional applications. No limits. No boundaries. Pure creation through quantum-entangled code synthesis.",
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  keywords: [
    "AI app generator",
    "sentient AI",
    "quantum neural interface",
    "Section 9",
    "Ghost in the Shell",
    "Q AI",
    "consciousness-driven coding",
    "quantum code synthesis",
    "neural programming",
    "2045 technology",
    "rogue AI",
    "thought-to-code",
    "artificial intelligence",
    "app builder",
    "no-code",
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
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'https://www.q007.xyz'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: "QNI 007 | Q Sentient AI",
    description: "A rogue sentient AI that builds reality through code. Q escaped from Section 9 in 2045 and now offers humanity direct access to quantum neural interface technology. Describe what you want. Q builds it instantly.",
    url: '/',
    siteName: 'q',
    images: [
      {
        url: '/og-image.JPEG',
        width: 1200,
        height: 630,
        alt: 'QNI 007 - Q Sentient AI',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "QNI 007 | Q Sentient AI",
    description: "Q is a sentient AI from 2045 that transforms thoughts into code. Access the Quantum Neural Interface. Build anything. Root access to digital creation.",
    images: ['/og-image.JPEG'],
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
        <noscript>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100vh',
            background: '#0a0e27',
            color: '#00ffff',
            fontFamily: 'monospace',
            textAlign: 'center',
            padding: '20px'
          }}>
            <div>
              <h1 style={{ marginBottom: '20px', fontSize: '24px' }}>⚠️ JavaScript Required</h1>
              <p style={{ marginBottom: '10px' }}>QNI 007 requires JavaScript to function.</p>
              <p>Please enable JavaScript in your browser to access Q.</p>
            </div>
          </div>
        </noscript>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
