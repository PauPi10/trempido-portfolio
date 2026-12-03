// pickplanner.com — one site, nine country editions.
//
// Every edition is a real market of the iOS app (Market enum in Models.swift):
// its own recipe book, its own supermarkets, its own currency. The language is
// a property of the edition, not the other way round: /uk and /au are both
// English, /be is Dutch and /be-fr is French.
//
// Safe to import from client components: no recipe JSON lives here.

export type Lang = "en" | "es" | "de" | "it" | "nl" | "fr"
export type Loc = "us" | "uk" | "au" | "es" | "de" | "it" | "nl" | "be" | "be-fr"

export const SITE = {
  name: "Pick",
  host: "pickplanner.com",
  origin: "https://pickplanner.com",
  appStoreId: "6794273453",
  supportEmail: "hello@trempido.com",
  company: {
    name: "TREMPIDO SL",
    taxId: "B75830257",
    address: "Carrer Nil Fabra 16, Escalera A, Ático 2ª, 08012 Barcelona, España",
  },
  /** Bump when prices, catalogs or copy change: it is the sitemap's lastmod. */
  updated: "2026-12-02",
} as const

type Edition = {
  lang: Lang
  /** URL prefix on pickplanner.com ("" = the root edition). */
  prefix: string
  hreflang: string
  ogLocale: string
  /** App Store storefront for the download links. */
  storefront: string
  /** Key into lib/pick/data/stores.json. */
  market: "us" | "uk" | "au" | "es" | "de" | "it" | "nl" | "be"
  /** Key into lib/pick/data/<catalog>.json. */
  catalog: string
  currency: string
  money: (n: number) => string
  /** Subscription prices, read from App Store Connect on 2026-12-02. */
  yearly: string
  weekly: string
  /** Country name in the edition's own language, for the edition switcher. */
  label: string
  /** The same name as it reads inside a sentence ("recipes for the US"). */
  country: string
  flag: string
}

// Amounts never break across lines: the space next to the € sign is a non-breaking one.
const comma = (n: number, d = 2) => n.toFixed(d).replace(".", ",")

export const EDITIONS: Record<Loc, Edition> = {
  us: {
    lang: "en", prefix: "", hreflang: "en-US", ogLocale: "en_US", storefront: "us", market: "us", catalog: "us",
    currency: "USD", money: (n) => `$${n.toFixed(2)}`, yearly: "$34.99", weekly: "$9.99",
    label: "United States", country: "the US", flag: "🇺🇸",
  },
  uk: {
    lang: "en", prefix: "/uk", hreflang: "en-GB", ogLocale: "en_GB", storefront: "gb", market: "uk", catalog: "uk",
    currency: "GBP", money: (n) => `£${n.toFixed(2)}`, yearly: "£34.99", weekly: "£9.99",
    label: "United Kingdom", country: "the UK", flag: "🇬🇧",
  },
  au: {
    lang: "en", prefix: "/au", hreflang: "en-AU", ogLocale: "en_AU", storefront: "au", market: "au", catalog: "au",
    currency: "AUD", money: (n) => `$${n.toFixed(2)}`, yearly: "$59.99", weekly: "$14.99",
    label: "Australia", country: "Australia", flag: "🇦🇺",
  },
  es: {
    lang: "es", prefix: "/es", hreflang: "es-ES", ogLocale: "es_ES", storefront: "es", market: "es", catalog: "es",
    currency: "EUR", money: (n) => `${comma(n)}\u00a0€`, yearly: "34,99\u00a0€", weekly: "9,99\u00a0€",
    label: "España", country: "España", flag: "🇪🇸",
  },
  de: {
    lang: "de", prefix: "/de", hreflang: "de-DE", ogLocale: "de_DE", storefront: "de", market: "de", catalog: "de",
    currency: "EUR", money: (n) => `${comma(n)}\u00a0€`, yearly: "34,99\u00a0€", weekly: "9,99\u00a0€",
    label: "Deutschland", country: "Deutschland", flag: "🇩🇪",
  },
  it: {
    lang: "it", prefix: "/it", hreflang: "it-IT", ogLocale: "it_IT", storefront: "it", market: "it", catalog: "it",
    currency: "EUR", money: (n) => `${comma(n)}\u00a0€`, yearly: "34,99\u00a0€", weekly: "9,99\u00a0€",
    label: "Italia", country: "Italia", flag: "🇮🇹",
  },
  nl: {
    lang: "nl", prefix: "/nl", hreflang: "nl-NL", ogLocale: "nl_NL", storefront: "nl", market: "nl", catalog: "nl",
    currency: "EUR", money: (n) => `€\u00a0${comma(n)}`, yearly: "€\u00a034,99", weekly: "€\u00a09,99",
    label: "Nederland", country: "Nederland", flag: "🇳🇱",
  },
  be: {
    lang: "nl", prefix: "/be", hreflang: "nl-BE", ogLocale: "nl_BE", storefront: "be", market: "be", catalog: "be-nl",
    currency: "EUR", money: (n) => `€\u00a0${comma(n)}`, yearly: "€\u00a034,99", weekly: "€\u00a09,99",
    label: "België", country: "België", flag: "🇧🇪",
  },
  "be-fr": {
    lang: "fr", prefix: "/be-fr", hreflang: "fr-BE", ogLocale: "fr_BE", storefront: "be", market: "be", catalog: "be-fr",
    currency: "EUR", money: (n) => `${comma(n)}\u00a0€`, yearly: "34,99\u00a0€", weekly: "9,99\u00a0€",
    label: "Belgique", country: "Belgique", flag: "🇧🇪",
  },
}

export const ALL_LOCS = Object.keys(EDITIONS) as Loc[]

/**
 * Editions that are live. The site launches country by country: an edition is
 * added here once it has been reviewed end to end (design, copy, SEO). The
 * others are fully built but answer 404 and appear nowhere (no links, no
 * hreflang, no sitemap) until then. Only the legal documents of the US edition
 * stay reachable, because the App Store links to them in English.
 *
 * When "us" goes live, also remove the "/" → "/es" redirect in next.config.mjs.
 */
const LIVE: Loc[] = ["us", "uk", "au", "es", "de", "it", "nl", "be", "be-fr"]
// PICK_ALL_EDITIONS=1 (local preview only) shows every edition, to review the ones that are not live yet.
export const PUBLISHED: Loc[] = process.env.PICK_ALL_EDITIONS ? ALL_LOCS : LIVE
export const LOCS = PUBLISHED
export const isPublished = (loc: Loc) => PUBLISHED.includes(loc)

/** "$30" / "30 €" / "€ 30": whole amounts without the decimals. */
export function moneyShort(loc: Loc, n: number) {
  const full = EDITIONS[loc].money(n)
  return Number.isInteger(n) ? full.replace(/[.,]00/, "") : full
}
export const isLoc = (s: string): s is Loc => s in EDITIONS
export const ed = (loc: Loc) => EDITIONS[loc]
export const langOf = (loc: Loc) => EDITIONS[loc].lang

/**
 * Editions that share one recipe book (same ids, same dishes): the US and
 * Australian catalogs, and the two Belgian ones. Only these get per-recipe
 * hreflang; every other recipe exists in exactly one edition.
 */
export const RECIPE_TWINS: Loc[][] = [["us", "au"], ["be", "be-fr"]]
export const twinsOf = (loc: Loc): Loc[] => RECIPE_TWINS.find((g) => g.includes(loc)) ?? [loc]

// ── URLs ─────────────────────────────────────────────────────────────────────

export type Section = "recipes" | "ideas" | "plans" | "stores" | "compare"

/** URL segment of each section, in the language of the edition. */
export const SEGMENTS: Record<Section, Record<Lang, string>> = {
  recipes: { en: "recipes", es: "recetas", de: "rezepte", it: "ricette", nl: "recepten", fr: "recettes" },
  ideas: { en: "meal-ideas", es: "ideas", de: "ideen", it: "idee", nl: "ideeen", fr: "idees" },
  plans: { en: "meal-plans", es: "menu-semanal", de: "wochenplan", it: "menu-settimanale", nl: "weekmenu", fr: "menu-de-la-semaine" },
  stores: { en: "supermarkets", es: "supermercados", de: "supermaerkte", it: "supermercati", nl: "supermarkten", fr: "supermarches" },
  compare: { en: "compare", es: "comparar", de: "vergleich", it: "confronto", nl: "vergelijk", fr: "comparer" },
}

export const seg = (loc: Loc, s: Section) => SEGMENTS[s][langOf(loc)]

export const url = {
  home: (loc: Loc) => ed(loc).prefix || "/",
  section: (loc: Loc, s: Section) => `${ed(loc).prefix}/${seg(loc, s)}`,
  recipe: (loc: Loc, id: string) => `${ed(loc).prefix}/${seg(loc, "recipes")}/${id}`,
  idea: (loc: Loc, slug: string) => `${ed(loc).prefix}/${seg(loc, "ideas")}/${slug}`,
  plan: (loc: Loc, slug: string) => `${ed(loc).prefix}/${seg(loc, "plans")}/${slug}`,
  store: (loc: Loc, slug: string) => `${ed(loc).prefix}/${seg(loc, "stores")}/${slug}`,
  compare: (loc: Loc, slug: string) => `${ed(loc).prefix}/${seg(loc, "compare")}/${slug}`,
  /** Legal documents exist in English and Spanish only (the contract languages). */
  legal: (loc: Loc, doc: "privacy" | "terms" | "legal" | "support") => {
    if (langOf(loc) === "es") {
      return { privacy: "/es/privacidad", terms: "/es/terminos", legal: "/es/aviso-legal", support: "/support" }[doc]
    }
    return `/${doc}`
  },
}

export const abs = (path: string) => `${SITE.origin}${path === "/" ? "" : path}`

/**
 * App Store link for an edition. `ct` is Apple's campaign token: App Store
 * Connect → Analytics → Sources lists installs under it, so every page type
 * reports its own conversions ("web-recipe", "web-plan", …).
 */
export const appStore = (loc: Loc, ct = "web") =>
  `https://apps.apple.com/${ed(loc).storefront}/app/id${SITE.appStoreId}?ct=${ct}&mt=8`

/** hreflang map for a page that exists at `byLoc[loc]` in each listed edition. */
export function hreflangs(byLoc: Partial<Record<Loc, string>>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const loc of LOCS) {
    const p = byLoc[loc]
    if (p) out[ed(loc).hreflang] = abs(p)
  }
  // Generic-language fallbacks: one edition speaks for each language.
  if (byLoc.es) out["es"] = abs(byLoc.es)
  if (byLoc.de) out["de"] = abs(byLoc.de)
  if (byLoc.it) out["it"] = abs(byLoc.it)
  if (byLoc.nl) out["nl"] = abs(byLoc.nl)
  if (byLoc["be-fr"]) out["fr"] = abs(byLoc["be-fr"])
  if (byLoc.us) {
    out["en"] = abs(byLoc.us)
    out["x-default"] = abs(byLoc.us)
  }
  return out
}

export const dishImg = (id: string, size: 320 | 640 = 640) => `/images/pick/r/${id}-${size}.webp`
export const storeLogo = (logo: string) => `/images/pick/stores/${logo}.webp`
