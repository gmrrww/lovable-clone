import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { ThemeProvider } from "@/components/theme-provider";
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
  title: "Terminal Builder | AI Application Generator",
  description: "A terminal-based interface for building applications with AI. Describe what you want to build and get a working prototype instantly. Modern cyberpunk-themed development environment with real-time code generation.",
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  keywords: [
    "AI app generator",
    "terminal interface",
    "application builder",
    "AI code generation",
    "automated coding",
    "app builder",
    "no-code",
    "low-code",
    "artificial intelligence",
    "developer tools",
    "web development",
    "rapid prototyping",
    "cyberpunk terminal"
  ],
  authors: [{ name: "Terminal Builder" }],
  creator: "Terminal Builder",
  publisher: "Terminal Builder",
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
    title: "Terminal Builder | AI Application Generator",
    description: "Terminal-based AI application builder. Describe your app idea and get a working prototype instantly. Cyberpunk-themed development environment with real-time code generation.",
    url: '/',
    siteName: 'Terminal Builder',
    images: [
      {
        url: '/og-image.JPEG',
        width: 1200,
        height: 630,
        alt: 'Terminal Builder - AI Application Generator',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Terminal Builder | AI Application Generator",
    description: "Terminal-based AI application builder. Describe your idea, get working code instantly. Modern cyberpunk development environment.",
    images: ['/og-image.JPEG'],
    creator: '@terminal_builder',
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{
          __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='light'){document.documentElement.classList.remove('dark')}else{document.documentElement.classList.add('dark')}}catch(e){}})();`
        }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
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
              <p style={{ marginBottom: '10px' }}>Terminal Builder requires JavaScript to function.</p>
              <p>Please enable JavaScript in your browser to continue.</p>
            </div>
          </div>
        </noscript>
        <ThemeProvider>
          {children}
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
