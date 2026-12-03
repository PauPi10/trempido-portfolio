// The shopping ticket of a set of dishes, computed the way the app does it
// (Pick/Sources/Store.swift, buildBasket): quantities added up across the
// week, converted to the unit the product is sold in, rounded UP to whole
// packs, with the pantry basics counted apart from the total.
//
// The tables are the app's own (Resources/prices_<market>.json, copied to
// data/prices-<catalog>.json by scripts/pick-sync.py): typical pack sizes and
// prices, written by hand, one table per recipe book. Each is indexed by the
// ingredient names of its own book and carries the conversion from recipe
// units to the unit the pack is sold in (the US table in ounces, the others
// metric), so the same code serves every edition.

import pricesUs from "./data/prices-us.json"
import pricesUk from "./data/prices-uk.json"
import pricesAu from "./data/prices-au.json"
import pricesEs from "./data/prices-es.json"
import pricesDe from "./data/prices-de.json"
import pricesIt from "./data/prices-it.json"
import pricesNl from "./data/prices-nl.json"
import pricesBeNl from "./data/prices-be-nl.json"
import pricesBeFr from "./data/prices-be-fr.json"
import revised from "./data/prices-revised.json"
import type { Recipe } from "./catalog"
import { ed, type Loc } from "./site"

export type ShelfProduct = { aisle: string; staple: boolean; pack: number; unit: string; price: number; conv: Record<string, number> }
type Table = Record<string, ShelfProduct>

/** By catalog key (lib/pick/data/<catalog>.json), like the recipe books. */
const TABLES: Record<string, Table> = {
  us: pricesUs as unknown as Table, uk: pricesUk as unknown as Table, au: pricesAu as unknown as Table,
  es: pricesEs as unknown as Table, de: pricesDe as unknown as Table, it: pricesIt as unknown as Table,
  nl: pricesNl as unknown as Table, "be-nl": pricesBeNl as unknown as Table, "be-fr": pricesBeFr as unknown as Table,
}
const tableOf = (loc: Loc): Table | undefined => TABLES[ed(loc).catalog]

/** When each table was last revised ("2026-11"): the month the app's file was last changed, written by the sync. */
const REVISED = revised as Record<string, string>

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

export const hasPriceTable = (loc: Loc) => !!tableOf(loc)

export function ticket(loc: Loc, list: Recipe[], people: number): Ticket | null {
  const table = tableOf(loc)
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

/**
 * Facts about the table itself, for the page that explains the method.
 * `book` is the edition's recipe book: the sample rows and the pantry basics
 * named on the page are the ones the book uses most, unless the copy of the
 * edition names its own (`sample`, `stapleNames`).
 */
export function priceTableFacts(loc: Loc, book: Recipe[] = [], pick: { sample?: string[]; stapleNames?: string[] } = {}) {
  const table = tableOf(loc)
  if (!table) return null
  const rows = Object.values(table)
  const packs = rows.filter((p) => !p.staple).map((p) => p.price).sort((a, b) => a - b)
  // How many recipes use each product, to choose rows a reader will recognise.
  const uses = new Map<string, number>()
  for (const r of book) for (const name of new Set(r.ingredients.map((i) => i.name))) uses.set(name, (uses.get(name) ?? 0) + 1)
  const ranked = [...uses.entries()].filter(([n]) => table[n]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([n]) => n)
  // One row per aisle first, so the sample is not six vegetables.
  const seen = new Set<string>()
  const auto = ranked.filter((n) => !table[n].staple && !seen.has(table[n].aisle) && !!seen.add(table[n].aisle)).slice(0, 6)
  return {
    products: rows.length,
    staples: rows.filter((p) => p.staple).length,
    revised: REVISED[ed(loc).catalog] ?? "",
    cheapest: packs[0],
    dearest: packs[packs.length - 1],
    /** A few rows as they are in the table, to show what "a pack" means. */
    sample: (pick.sample ?? auto).filter((n) => table[n]).map((n) => ({ name: n, ...table[n] })),
    stapleNames: (pick.stapleNames ?? ranked.filter((n) => table[n].staple).slice(0, 10)).filter((n) => table[n]?.staple),
  }
}
