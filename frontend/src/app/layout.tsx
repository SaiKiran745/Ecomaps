import type { Metadata } from "next";
import MapKitScript from "@/components/MapKitScript";
import "./globals.css";

export const metadata: Metadata = {
  title: "EcoTraffic — Hybrid Navigation",
  description:
    "Apple Maps rendering · Google routing · Vehicle-aware emissions scoring. Compare routes by ETA, congestion, and eco impact.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-gray-950 text-gray-100 antialiased">
        {/* MapKit JS loader — client component wraps the onLoad handler */}
        <MapKitScript />

        <nav className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
            <a href="/" className="flex items-center gap-2 font-bold text-lg text-blue-400">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
              </svg>
              EcoTraffic
            </a>
            <div className="flex gap-6 text-sm text-gray-400">
              <a href="/" className="hover:text-blue-400 transition-colors">Search</a>
              <a href="/about" className="hover:text-blue-400 transition-colors">Methodology</a>
            </div>
          </div>
        </nav>

        {children}

        <footer className="border-t border-gray-800 py-6 text-center text-xs text-gray-600 mt-16">
          EcoTraffic · Apple MapKit JS rendering · Google Routes + Places · Emissions are heuristic estimates
        </footer>
      </body>
    </html>
  );
}
