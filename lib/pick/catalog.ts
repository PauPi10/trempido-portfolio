// The recipe books of the nine editions, synced from the iOS app by
// scripts/pick-sync.py. SERVER ONLY: ~6 MB of JSON, never import this from a
// "use client" component.

import us from "./data/us.json"
import uk from "./data/uk.json"
import au from "./data/au.json"
import es from "./data/es.json"
import de from "./data/de.json"
import it from "./data/it.json"
import nl from "./data/nl.json"
import beNl from "./data/be-nl.json"
import beFr from "./data/be-fr.json"
import storesJson from "./data/stores.json"
import { ed, type Loc } from "./site"

export type Ingredient = { name: string; emoji: string; qty: number; unit: string; category: string }

export type Recipe = {
  id: string
  name: string
  emoji: string
  /** "comida" = lunch only, "cena" = dinner only, "ambas" = either (the app's own keys). */
  meal: "comida" | "cena" | "ambas"
  format: string
  cuisine: string
  star: string
  /** Canonical English vibe key ("Protein Packed", …). */
  vibe: string
  /** Hands-on minutes. */
  minutes: number
  /** Clock time, when the app has it. */
  totalMinutes?: number
  /** Estimated cost of one serving, in the edition's currency. */
  price: number
  kcal: number
  carbs: number
  protein: number
  fats: number
  dietary: string[]
  allergens: string[]
  proteins: string[]
  appliances: string[]
  ingredients: Ingredient[]
  instructions: string[]
}

export type Store = { slug: string; name: string; logo: string }

const BOOKS: Record<string, Recipe[]> = {
  us: us as Recipe[], uk: uk as Recipe[], au: au as Recipe[], es: es as Recipe[], de: de as Recipe[],
  it: it as Recipe[], nl: nl as Recipe[], "be-nl": beNl as Recipe[], "be-fr": beFr as Recipe[],
}

const BY_ID = new Map<string, Map<string, Recipe>>()
for (const [k, rows] of Object.entries(BOOKS)) BY_ID.set(k, new Map(rows.map((r) => [r.id, r])))

export const recipes = (loc: Loc): Recipe[] => BOOKS[ed(loc).catalog]
export const recipe = (loc: Loc, id: string) => BY_ID.get(ed(loc).catalog)!.get(id)
export const stores = (loc: Loc): Store[] => (storesJson as Record<string, Store[]>)[ed(loc).market]
export const store = (loc: Loc, slug: string) => stores(loc).find((s) => s.slug === slug)

// ── what the website gives away ──────────────────────────────────────────────
// The recipe book is the product, so the site only shows a taste of it: a
// fixed sample per edition gets a page (and even there the method stays in the
// app). Every other dish appears as a card with no page behind it.

/** Recipes per edition that get their own page. */
export const SAMPLE_SIZE = 36

function hashStr(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

const SAMPLES = new Map<string, Set<string>>()
function sampleOf(catalog: string): Set<string> {
  let set = SAMPLES.get(catalog)
  if (set) return set
  // Same dishes in the twin books (US/AU, BE nl/fr): the order only depends on the id.
  const byVibe = new Map<string, Recipe[]>()
  for (const r of BOOKS[catalog]) byVibe.set(r.vibe, [...(byVibe.get(r.vibe) ?? []), r])
  const per = Math.ceil(SAMPLE_SIZE / Math.max(1, byVibe.size))
  const picked: Recipe[] = []
  for (const list of byVibe.values()) {
    picked.push(...[...list].sort((a, b) => hashStr(a.id) - hashStr(b.id) || a.id.localeCompare(b.id)).slice(0, per))
  }
  set = new Set(picked.slice(0, SAMPLE_SIZE).map((r) => r.id))
  SAMPLES.set(catalog, set)
  return set
}

export const isPublic = (loc: Loc, id: string) => sampleOf(ed(loc).catalog).has(id)
export const publicRecipes = (loc: Loc): Recipe[] => recipes(loc).filter((r) => isPublic(loc, r.id))

/** Distinct dishes across every edition (the twin catalogs count once). */
export const TOTAL_RECIPES = new Set(
  Object.entries(BOOKS).flatMap(([k, rows]) => (k === "au" || k === "be-fr" ? [] : rows.map((r) => `${k}:${r.id}`))),
).size

export const clock = (r: Recipe) => r.totalMinutes ?? r.minutes
export const isLunch = (r: Recipe) => r.meal !== "cena"
export const isDinner = (r: Recipe) => r.meal !== "comida"

// ── numbers the pages quote ─────────────────────────────────────────────────

const round2 = (n: number) => Math.round(n * 100) / 100
const pct = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))]

const STATS = new Map<Loc, ReturnType<typeof computeStats>>()
function computeStats(loc: Loc) {
  const all = recipes(loc)
  const prices = all.map((r) => r.price).sort((a, b) => a - b)
  return {
    count: all.length,
    avgPrice: round2(prices.reduce((s, p) => s + p, 0) / prices.length),
    medianPrice: pct(prices, 0.5),
    /** "Cheap" for this market: the cheapest third of the book, rounded to a clean figure. */
    cheapLine: cleanFigure(pct(prices, 0.33)),
    minPrice: prices[0],
    maxPrice: prices[prices.length - 1],
    under30: all.filter((r) => clock(r) <= 30).length,
    vegetarian: all.filter((r) => r.dietary.includes("vegetarian")).length,
    vegan: all.filter((r) => r.dietary.includes("vegan")).length,
    stores: stores(loc).length,
  }
}
export function stats(loc: Loc) {
  let s = STATS.get(loc)
  if (!s) STATS.set(loc, (s = computeStats(loc)))
  return s
}

/** 2.37 → 2.5, 1.12 → 1, 4.2 → 4: thresholds people actually type into a search box. */
function cleanFigure(n: number) {
  return n < 2 ? Math.max(1, Math.round(n * 2) / 2) : Math.round(n * 2) / 2
}

// ── quantities ──────────────────────────────────────────────────────────────

/** Ingredient quantity as the app shows it: 0.75 cup → "¾ cup", 140 g → "140 g". */
/** Units that take a plural, by the exact word each recipe book uses. Abbreviations (g, ml, tbsp, EL, cda…) never change. */
const UNIT_PLURAL: Record<string, string> = {
  piece: "pieces", clove: "cloves", cup: "cups",
  diente: "dientes",
  Zehe: "Zehen",
  cucchiaio: "cucchiai", cucchiaino: "cucchiaini", spicchio: "spicchi",
  stuk: "stuks", teen: "tenen",
  "pièce": "pièces", gousse: "gousses",
}

/** Ingredient quantity as the app shows it: 0.75 cup → "¾ cup", 140 g → "140 g", 3 clove → "3 cloves". */
export function qtyLabel(qty: number, unit: string): string {
  const fractions: Record<string, string> = { "0.25": "¼", "0.33": "⅓", "0.5": "½", "0.66": "⅔", "0.67": "⅔", "0.75": "¾" }
  const rounded = Math.round(qty * 100) / 100
  const whole = Math.floor(rounded)
  const rest = Math.round((rounded - whole) * 100) / 100
  const frac = fractions[String(rest)]
  let n: string
  if (frac) n = whole > 0 ? `${whole}${frac}` : frac
  else n = String(rounded % 1 === 0 ? rounded : rounded.toFixed(2).replace(/0$/, ""))
  // Plural from two up (French and the rest agree there); the number and its unit stay on one line.
  const word = rounded >= 2 ? UNIT_PLURAL[unit] ?? unit : unit
  return `${n}\u00a0${word}`
}

export const AISLE_ORDER = ["Produce", "Meat & Seafood", "Dairy & Eggs", "Bakery", "Frozen", "Pantry"]

/** Ingredients of a set of dishes, merged and grouped by aisle like the app's list. */
export function groceryList(list: Recipe[], servings: number) {
  const byAisle = new Map<string, Map<string, Ingredient>>()
  for (const r of list) {
    for (const ing of r.ingredients) {
      const aisle = byAisle.get(ing.category) ?? new Map<string, Ingredient>()
      const key = `${ing.name}|${ing.unit}`
      const prev = aisle.get(key)
      aisle.set(key, prev ? { ...prev, qty: prev.qty + ing.qty * servings } : { ...ing, qty: ing.qty * servings })
      byAisle.set(ing.category, aisle)
    }
  }
  return AISLE_ORDER.filter((a) => byAisle.has(a)).map((a) => ({
    aisle: a,
    items: [...byAisle.get(a)!.values()].sort((x, y) => x.name.localeCompare(y.name)),
  }))
}

/** Dishes close to `r`: same star ingredient or format first, then price and time. Deterministic. */
export function related(loc: Loc, r: Recipe, limit = 6): Recipe[] {
  const score = (x: Recipe) =>
    (x.star === r.star ? 0 : 40) + (x.format === r.format ? 0 : 20) + (x.vibe === r.vibe ? 0 : 10) +
    Math.abs(x.price - r.price) * 3 + Math.abs(clock(x) - clock(r)) / 30
  return publicRecipes(loc)
    .filter((x) => x.id !== r.id)
    .sort((a, b) => score(a) - score(b) || a.id.localeCompare(b.id))
    .slice(0, limit)
}
