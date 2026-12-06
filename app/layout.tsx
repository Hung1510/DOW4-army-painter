import "@fontsource-variable/oswald";
import "@fontsource-variable/inter";
import "./globals.css";

import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { CompareTray } from "@/components/CompareTray";
import { Hotkeys } from "@/components/Hotkeys";
import { LiveCountsProvider } from "@/components/LiveCounts";
import { ToastProvider } from "@/components/Toast";
import { Tracker } from "@/components/Tracker";
import { totals } from "@/lib/data";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `Dawn of War 4 Army Painter Codes & Color Schemes with Screenshots | ${site.name}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  keywords: site.keywords,
  applicationName: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: site.locale,
    url: "/",
    title: `Dawn of War 4 Army Painter Codes & Color Schemes | ${site.name}`,
    description: site.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `Dawn of War 4 Army Painter Codes`,
    description: site.description,
    ...(site.twitter ? { site: site.twitter } : {}),
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  verification: {
    ...(site.googleVerification ? { google: site.googleVerification } : {}),
    // Bing also powers ChatGPT / Copilot search results
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
      : {}),
  },
  category: "games",
};

export const viewport: Viewport = {
  themeColor: "#0b0c0e",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-grim min-h-dvh">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: site.name,
            alternateName: ["DoW4 Codex", "Dawn of War 4 Army Painter Codes", "DoW4 Army Painter Codes"],
            url: site.url,
            description: site.description,
            potentialAction: {
              "@type": "SearchAction",
              target: { "@type": "EntryPoint", urlTemplate: `${site.url}/schemes?q={search_term_string}` },
              "query-input": "required name=search_term_string",
            },
          }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-gold focus:px-4 focus:py-2 focus:text-void"
        >
          Skip to content
        </a>
        <ToastProvider>
          <LiveCountsProvider>
          <Header hud={totals()} />
          <main id="main">{children}</main>
          <Footer />
          <Hotkeys />
          <CompareTray />
          <Tracker />
          </LiveCountsProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
