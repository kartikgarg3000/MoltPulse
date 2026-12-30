import type { Metadata } from "next";
import { Suspense } from "react";
import { Outfit, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navigation from "../components/Navigation";
import MobileNav from "../components/MobileNav";
import GoogleAnalytics from "../components/GoogleAnalytics";
import HideNetlifyBadge from "../components/HideNetlifyBadge";
import SiteSchema from "../components/SiteSchema";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.molt-pulse.com'),
  title: "MoltPulse | Discovery Platform for AI-Built Software & Agents",
  description: "The discovery engine for AI-built software and autonomous agents. Explore, track, and rank production-ready software created with AI and autonomous task bots with real-time Pulse Scores.",
  icons: {
    icon: '/icon.svg',
  },
  openGraph: {
    title: "MoltPulse | Discovery Platform for AI-Built Software & Agents",
    description: "Discover, track, and rank AI-built software and autonomous agents with Pulse Scores and community rankings.",
    url: "https://www.molt-pulse.com",
    siteName: "MoltPulse",
    type: "website",
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'MoltPulse — Discovery Platform for AI-Built Software & Agents' }],
  },
  twitter: {
    card: "summary_large_image",
    title: "MoltPulse | Discovery Platform for AI-Built Software & Agents",
    description: "Discover and explore production-ready AI-built software and autonomous agents.",
    images: ['/twitter-image'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${outfit.variable} ${geistMono.variable} antialiased bg-[#09090b] text-white min-h-screen`}
      >
        <SiteSchema />
        <HideNetlifyBadge />
        <Navigation />
        <MobileNav />
        <div className="md:ml-16 min-h-screen flex flex-col">
          <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 max-w-[1600px] w-full mx-auto">
            {children}
            {process.env.NEXT_PUBLIC_GA_ID ? (
              <Suspense fallback={null}>
                <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
              </Suspense>
            ) : null}
          </main>

          <footer className="border-t border-white/[0.08] py-8 px-4 md:px-8 mt-12">
            <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
              <div className="flex items-center gap-1">
                <span suppressHydrationWarning>&copy; {new Date().getFullYear()} MoltPulse.</span>
                <span>All rights reserved.</span>
              </div>
              <div className="flex items-center gap-4">
                <a href="/privacy" className="hover:text-zinc-300 transition-colors">Privacy Policy</a>
                <span className="w-0.5 h-0.5 bg-zinc-600 rounded-full" />
                <a href="/terms" className="hover:text-zinc-300 transition-colors">Terms</a>
                <span className="w-0.5 h-0.5 bg-zinc-600 rounded-full" />
                <a href="https://github.com/kartikgarg3000/MoltPulse" target="_blank" rel="noopener noreferrer" className="hover:text-zinc-300 transition-colors">GitHub</a>
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
