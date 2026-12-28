import { Suspense } from "react";
import { LiveMatchProvider } from "@/components/providers/LiveMatchProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import Footer from "@/components/ui/Footer";
import Header from "@/components/ui/Header";
import { googleSans } from "@/helpers/fonts";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const metadata = {
  title: "Turf Tracker",
  description:
    "All players & Matches stats in one website designed specifically for Cherry & His friends",
  icons: {
    icon: "/images/logo.png",
    shortcut: "/images/logo.png",
    apple: "/images/logo.png",
  },
  appleWebApp: {
    capable: true,
    title: "Turf Tracker",
    statusBarStyle: "black-translucent",
  },
};

export const viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#171717" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${googleSans.className} relative min-h-dvh bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-200`}
      >
        <ThemeProvider>
          <Suspense fallback={null}>
            <LiveMatchProvider>
              <Header />
              {children}
              <Footer />
              {/* Transparent blurred bottom gesture bar blend for installed PWA */}
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[max(1.25rem,env(safe-area-inset-bottom))] bg-linear-to-t from-white/75 via-white/45 to-transparent dark:from-neutral-900/80 dark:via-neutral-900/35"
              />
            </LiveMatchProvider>
          </Suspense>
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
