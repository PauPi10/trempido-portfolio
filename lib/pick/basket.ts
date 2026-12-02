// The shopping ticket of a set of dishes, computed the way the app does it
// (Pick/Sources/Store.swift, buildBasket): quantities added up across the
// week, converted to the unit the product is sold in, rounded UP to whole
// packs, with the pantry basics counted apart from the total.
//
// The table is the app's own (Resources/prices_es.json, copied to
// data/prices-es.json): typical pack sizes and prices, written by hand. Only
// Spain has it on the site for now; every other edition returns null.

import pricesEs from "./data/prices-es.json"
import type { Recipe } from "./catalog"
import type { Loc } from "./site"

type ShelfProduct = { aisle: string; staple: boolean; pack: number; unit: string; price: number; conv: Record<string, number> }

const TABLES: Partial<Record<Loc, Record<string, ShelfProduct>>> = {
  es: pricesEs as unknown as Record<string, ShelfProduct>,
}

/** When each table was last revised (month of the app's price table). */
const REVISED: Partial<Record<Loc, string>> = { es: "2026-11" }

export type Ticket = {
  /** What the shop comes to: whole packs, pantry basics left out. */
  total: number
  /** The pantry basics the week uses, as whole packs. Not in `total`. */
  staples: number
  /** Value of what stays in the packs after the week. */
  leftover: number
  /** Products to buy, basics not counted. */
  lines: number
  /** Ingredients the table has no price for (they are left out of every figure). */
  unpriced: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

export const hasPriceTable = (loc: Loc) => !!TABLES[loc]

export function ticket(loc: Loc, list: Recipe[], people: number): Ticket | null {
  const table = TABLES[loc]
  if (!table) return null
  const need = new Map<string, number>()
  for (const r of list) {
    for (const ing of r.ingredients) {
      const p = table[ing.name]
      const amount = ing.qty * people * (p ? (p.conv[ing.unit] ?? 1) : 1)
      need.set(ing.name, (need.get(ing.name) ?? 0) + amount)
    }
  }
  let total = 0, staples = 0, leftover = 0, lines = 0, unpriced = 0
  for (const [name, amount] of need) {
    const p = table[name]
    if (!p) { unpriced++; continue }
    // Same rounding as the app: 400.0000001 g must not ask for a second jar.
    const packs = Math.max(1, Math.ceil(Math.round((amount / p.pack) * 1e4) / 1e4))
    const cost = packs * p.price
    if (p.staple) staples += cost
    else {
      total += cost
      lines++
      leftover += cost * Math.max(0, 1 - amount / (packs * p.pack))
    }
  }
  return { total: round2(total), staples: round2(staples), leftover: round2(leftover), lines, unpriced }
}

/** Facts about the table itself, for the page that explains the method. */
export function priceTableFacts(loc: Loc) {
  const table = TABLES[loc]
  if (!table) return null
  const rows = Object.values(table)
  const packs = rows.filter((p) => !p.staple).map((p) => p.price).sort((a, b) => a - b)
  return {
    products: rows.length,
    staples: rows.filter((p) => p.staple).length,
    revised: REVISED[loc]!,
    cheapest: packs[0],
    dearest: packs[packs.length - 1],
    /** A few rows as they are in the table, to show what "a pack" means. */
    sample: ["Arroz redondo", "Huevos", "Garbanzos cocidos", "Patata", "Pechuga de pollo", "Tomate triturado"]
      .filter((n) => table[n])
      .map((n) => ({ name: n, ...table[n] })),
    stapleNames: ["Aceite de oliva", "Sal gruesa", "Pimienta negra", "Azúcar", "Harina de trigo", "Vinagre de vino", "Pimentón dulce", "Comino molido", "Salsa de soja", "Miel"]
      .filter((n) => table[n]?.staple),
  }
}
