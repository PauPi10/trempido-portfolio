// Root document of pickplanner.com. Each country edition is its own static
// tree with the right <html lang>, so crawlers that never run JavaScript
// (every AI crawler) still read the language correctly.

import type { Metadata } from "next"
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google"
import { notFound } from "next/navigation"
import { Analytics } from "@vercel/analytics/next"
import { dict } from "@/lib/pick/i18n"
import { LOCS, SITE, ed, isLoc } from "@/lib/pick/site"
import "@/app/globals.css"
import "@/components/pick/pick.css"
import "@/components/pick/pick2.css"
import "@/components/pick/pick3.css"

// One family, one call: display and body weights come from the same request.
const hanken = Hanken_Grotesk({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-pick",
  display: "swap",
})

// The display face: chunky and friendly, close to the app's own heavy titles.
const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  weight: ["700", "800"],
  variable: "--font-pick-display",
  display: "swap",
})

export function generateStaticParams() {
  return LOCS.map((loc) => ({ loc }))
}

export async function generateMetadata({ params }: { params: Promise<{ loc: string }> }): Promise<Metadata> {
  const { loc } = await params
  if (!isLoc(loc)) return {}
  const t = dict(ed(loc).lang)
  return {
    metadataBase: new URL(SITE.origin),
    title: { default: t.home.title, template: `%s | ${t.meta.brand}` },
    applicationName: SITE.name,
    publisher: SITE.company.name,
    // Every page is indexable. Large image previews and full-length snippets
    // are what let the dish photos show in Google results and Discover.
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    formatDetection: { telephone: false },
    icons: {
      icon: [
        { url: "/images/pick/favicon-48.png", sizes: "48x48", type: "image/png" },
        { url: "/images/pick/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: "/images/pick/apple-icon.png",
    },
    // Safari's native "open in the App Store" banner on iPhone.
    itunes: { appId: SITE.appStoreId },
  }
}

export default async function PickLayout({ children, params }: { children: React.ReactNode; params: Promise<{ loc: string }> }) {
  const { loc } = await params
  if (!isLoc(loc)) notFound()
  return (
    <html lang={ed(loc).hreflang}>
      <body className="antialiased">
        <div className={`pick-theme ${hanken.variable} ${bricolage.variable}`}>{children}</div>
        <Analytics />
      </body>
    </html>
  )
}
