import { SITE, abs } from "@/lib/pick/site"

type Ld = object | null | undefined | false

/** Stable node ids, so the Organization, the WebSite and the app are one graph across pages. */
export const LD_ID = {
  org: `${SITE.origin}/#organization`,
  site: `${SITE.origin}/#website`,
  app: `${SITE.origin}/#app`,
}

/**
 * Inline JSON-LD structured data (server-rendered, never hydrated).
 * Empty entries are dropped, and "<" is escaped so a recipe name can never close the script tag.
 */
export function JsonLd({ data }: { data: Ld | Ld[] }) {
  const list = (Array.isArray(data) ? data : [data]).filter(Boolean)
  if (!list.length) return null
  const json = JSON.stringify(list.length === 1 ? list[0] : list).replace(/</g, "\\u003c")
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      ...(it.path ? { item: abs(it.path) } : {}),
    })),
  }
}

/**
 * ItemList for hub and plan pages: a curated set, each item its own URL.
 * Only pass URLs that have a page. With fewer than two there is no list to
 * describe, so nothing is emitted (JsonLd drops the null).
 */
export function itemListLd(name: string, urls: string[]) {
  if (urls.length < 2) return null
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: urls.length,
    itemListElement: urls.map((u, i) => ({ "@type": "ListItem", position: i + 1, url: abs(u) })),
  }
}

export function faqLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  }
}
