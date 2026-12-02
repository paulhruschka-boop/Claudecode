import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import localFont from "next/font/local";
import { NewsProvider } from "@/components/providers/NewsProvider";
import { UiProvider } from "@/components/providers/UiProvider";
import { AppHeader } from "@/components/shell/AppHeader";
import { BottomNav } from "@/components/shell/BottomNav";
import { PullToRefresh } from "@/components/shell/PullToRefresh";
import { ServiceWorker } from "@/components/shell/ServiceWorker";
import { themeScript } from "@/components/shell/ThemeToggle";
import "./globals.css";

const instrument = localFont({
  src: [
    { path: "../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "WorldPulse – Die Welt heute",
    template: "%s · WorldPulse",
  },
  description: "Die wichtigsten Nachrichten aus aller Welt – kompakt, aus seriösen Quellen, mit täglichem Quiz.",
  applicationName: "WorldPulse",
  appleWebApp: {
    capable: true,
    title: "WorldPulse",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#060709",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="de"
      className={`dark ${GeistSans.variable} ${GeistMono.variable} ${instrument.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <NewsProvider>
          <UiProvider>
            <a
              href="#inhalt"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-bg"
            >
              Zum Inhalt springen
            </a>
            <AppHeader />
            <PullToRefresh>
              <main id="inhalt" className="mx-auto w-full max-w-6xl px-4 pb-[calc(env(safe-area-inset-bottom)+7.5rem)] pt-6 sm:px-6 sm:pt-10 md:pb-24">
                {children}
              </main>
            </PullToRefresh>
            <BottomNav />
            <ServiceWorker />
          </UiProvider>
        </NewsProvider>
      </body>
    </html>
  );
}
