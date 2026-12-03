// Recipe hubs ("meal ideas"): every way a person narrows down what to cook.
// The fixed hubs are the app's own filters; the taxonomy hubs (dish type,
// cuisine, star ingredient) come from the fields each recipe book carries.

import { clock, isLunch, recipes, stats, type Recipe } from "./catalog"
import { langOf, type Loc } from "./site"
import { dict } from "./i18n"
import { TAXONOMY } from "./i18n/taxonomy"

export type HubGroup = "style" | "diet" | "protein" | "time" | "budget" | "meal" | "freefrom" | "kitchen" | "format" | "cuisine" | "star"

export const FIXED_HUBS = [
  "quick", "high-protein", "healthy", "family", "low-calorie", "fast-food",
  "vegetarian", "vegan", "pescatarian",
  "chicken", "beef", "pork", "fish",
  "under-20", "under-30",
  "cheap", "lunch", "dinner",
  "gluten-free", "dairy-free",
  "oven", "air-fryer",
] as const
export type FixedHub = (typeof FIXED_HUBS)[number]

const GROUP: Record<FixedHub, HubGroup> = {
  quick: "style", "high-protein": "style", healthy: "style", family: "style", "low-calorie": "style", "fast-food": "style",
  vegetarian: "diet", vegan: "diet", pescatarian: "diet",
  chicken: "protein", beef: "protein", pork: "protein", fish: "protein",
  "under-20": "time", "under-30": "time",
  cheap: "budget", lunch: "meal", dinner: "meal",
  "gluten-free": "freefrom", "dairy-free": "freefrom",
  oven: "kitchen", "air-fryer": "kitchen",
}

function fixedMatch(loc: Loc, key: FixedHub): (r: Recipe) => boolean {
  const cheap = stats(loc).cheapLine
  switch (key) {
    case "quick": return (r) => r.vibe === "Speedy Meals"
    case "high-protein": return (r) => r.vibe === "Protein Packed"
    case "healthy": return (r) => r.vibe === "Healthy Comfort"
    case "family": return (r) => r.vibe === "Family Favs"
    case "low-calorie": return (r) => r.vibe === "Low Calorie"
    case "fast-food": return (r) => r.vibe === "Fast Food"
    case "vegetarian": case "vegan": case "pescatarian": return (r) => r.dietary.includes(key)
    case "chicken": case "beef": case "pork": case "fish": return (r) => r.proteins.includes(key)
    case "under-20": return (r) => clock(r) <= 20
    case "under-30": return (r) => clock(r) <= 30
    case "cheap": return (r) => r.price <= cheap
    case "lunch": return (r) => isLunch(r)
    case "dinner": return (r) => r.meal === "cena"
    case "gluten-free": return (r) => !r.allergens.includes("gluten")
    case "dairy-free": return (r) => !r.allergens.includes("dairy")
    case "oven": return (r) => r.appliances.length === 1 && r.appliances[0] === "oven"
    case "air-fryer": return (r) => r.appliances.includes("airfryer")
  }
}

/**
 * One dictionary serves every edition of a language, but a few words do not
 * travel: "fakeaway" is British, in the US it is takeout.
 */
const HUB_OVERRIDE: Partial<Record<Loc, Partial<Record<FixedHub, { slug: string; title: string; lead: string }>>>> = {
  us: {
    "fast-food": {
      slug: "takeout-style-recipes",
      title: "Takeout-style recipes",
      lead: "{n} takeout favorites you can cook at home, each with its time and estimated cost per serving.",
    },
  },
}

export type Hub = {
  /** Stable id across editions: "quick", "format:pasta", "star:chicken"… */
  key: string
  group: HubGroup
  slug: string
  title: string
  lead: string
  list: Recipe[]
}

const MIN = 8
const CACHE = new Map<Loc, Hub[]>()

export function hubs(loc: Loc): Hub[] {
  const hit = CACHE.get(loc)
  if (hit) return hit
  const lang = langOf(loc)
  const d = dict(lang)
  const all = recipes(loc)
  const s = stats(loc)
  const out: Hub[] = []
  const fill = (text: string, n: number) =>
    text.replaceAll("{n}", String(n)).replaceAll("{price}", moneyOf(loc, s.cheapLine))

  for (const key of FIXED_HUBS) {
    const list = all.filter(fixedMatch(loc, key))
    if (list.length < MIN) continue
    const t = HUB_OVERRIDE[loc]?.[key] ?? d.hubs[key]
    out.push({ key, group: GROUP[key], slug: fill(t.slug, list.length), title: fill(t.title, list.length), lead: fill(t.lead, list.length), list })
  }

  // Taxonomy hubs: only values the edition's copywriter gave a title to.
  const tax = TAXONOMY[loc]
  for (const field of ["format", "cuisine", "star"] as const) {
    for (const [value, t] of Object.entries(tax?.[field] ?? {})) {
      const list = all.filter((r) => r[field] === value)
      if (list.length < MIN) continue
      out.push({ key: `${field}:${value}`, group: field, slug: t.slug, title: t.title, lead: fill(t.lead, list.length), list })
    }
  }

  // A slug can only belong to one hub.
  const seen = new Set<string>()
  const unique = out.filter((h) => (seen.has(h.slug) ? false : (seen.add(h.slug), true)))
  CACHE.set(loc, unique)
  return unique
}

import { ed } from "./site"
const moneyOf = (loc: Loc, n: number) => ed(loc).money(n)

export const hubBySlug = (loc: Loc, slug: string) => hubs(loc).find((h) => h.slug === slug)
export const hubByKey = (loc: Loc, key: string) => hubs(loc).find((h) => h.key === key)
/** Hubs a dish belongs to, most specific first. */
export function hubsOf(loc: Loc, r: Recipe): Hub[] {
  const order: HubGroup[] = ["star", "format", "cuisine", "diet", "style", "time", "budget", "freefrom", "meal", "protein", "kitchen"]
  return hubs(loc)
    .filter((h) => h.list.includes(r))
    .sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || a.list.length - b.list.length)
}
