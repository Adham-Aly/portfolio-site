import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Cosmos, CosmosEnd } from "@/components/cosmos";
import { SiteHeader } from "@/components/site-header";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

// Source Serif 4 is self-hosted rather than loaded through next/font/google
// because Google's builds drop its small caps and old-style figures, which the
// typography here relies on. The files are variable (weight 400–700, optical
// size 8–60) and subset to Latin; see src/app/fonts/LICENSE.md.
const sourceSerif = localFont({
  src: [
    { path: "./fonts/SourceSerif4-Roman.woff2", style: "normal", weight: "400 700" },
    { path: "./fonts/SourceSerif4-Italic.woff2", style: "italic", weight: "400 700" },
  ],
  display: "swap",
  variable: "--font-source-serif",
});

export const metadata: Metadata = {
  // Lets every other route express canonical/og:url as a relative path.
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  category: "technology",
  keywords: [
    "Adham Aly",
    "AI Engineer",
    "Machine Learning",
    "Large Language Models",
    "AI Agents",
    "Automation",
    "Robotics",
    "Computer Science",
    "University of Toronto",
    "Open Source",
    "Software Engineer",
  ],
  // Deliberately no `alternates.canonical` here: canonical URLs are declared
  // per page. A canonical set on the layout would be inherited by every route
  // that forgot to override it, pointing the whole site at the home page.
  openGraph: {
    ...baseOpenGraph,
    type: "website",
    url: "/",
    title: siteConfig.name,
    description: siteConfig.description,
  },
  twitter: {
    ...baseTwitter,
    title: siteConfig.name,
    description: siteConfig.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      // Allow full-size image previews and untruncated snippets.
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

// The site is light only: one theme colour (the page's paper) and a colour
// scheme that tells browsers not to darken it for dark-mode visitors.
export const viewport: Viewport = {
  themeColor: "#fdfdfb",
  colorScheme: "only light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={sourceSerif.variable}>
      <body>
        <Cosmos />
        <a
          href="#main"
          className="sr-only bg-foreground px-3 py-2 text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="pb-6 lg:pb-12">
          {children}
        </main>
        <CosmosEnd />
      </body>
    </html>
  );
}
