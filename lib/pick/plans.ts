// Ready-made weekly menus, built from the edition's recipe book the way the
// app's planner does it: never the same star ingredient twice, formats and
// cuisines spread out, lunches only from dishes marked for lunch.
//
// The menus rotate with the ISO week (the seed), so a page that says "this
// week" really is a different menu next week.

import { hasPriceTable, ticket, type Ticket } from "./basket"
import { clock, isDinner, isLunch, recipes, stores, type Recipe } from "./catalog"
import { ed, type Loc } from "./site"

export type PlanKey =
  | "week" | "budget" | "budget-mid" | "family" | "for-one" | "full-week"
  | "vegetarian" | "vegan" | "pescatarian" | "high-protein" | "low-calorie" | "quick"

type PlanDef = {
  key: PlanKey
  people: number
  nights: number
  /** Lunch + dinner each day instead of dinner only. */
  both?: boolean
  /** Which budget of the edition caps the week, if any. */
  budget?: "low" | "mid"
  filter?: (r: Recipe) => boolean
}

export const PLAN_DEFS: PlanDef[] = [
  // The main weekly menu is planned to the edition's everyday budget, like a real user's week would be.
  { key: "week", people: 2, nights: 5, budget: "mid" },
  { key: "budget", people: 2, nights: 5, budget: "low" },
  { key: "budget-mid", people: 2, nights: 5, budget: "mid" },
  { key: "family", people: 4, nights: 5, filter: (r) => r.vibe === "Family Favs" || r.vibe === "Healthy Comfort" },
  { key: "for-one", people: 1, nights: 5 },
  { key: "full-week", people: 2, nights: 7, both: true },
  { key: "vegetarian", people: 2, nights: 5, filter: (r) => r.dietary.includes("vegetarian") },
  { key: "vegan", people: 2, nights: 5, filter: (r) => r.dietary.includes("vegan") },
  { key: "pescatarian", people: 2, nights: 5, filter: (r) => r.dietary.includes("pescatarian") },
  { key: "high-protein", people: 2, nights: 5, filter: (r) => r.protein >= 30 },
  { key: "low-calorie", people: 2, nights: 5, filter: (r) => r.kcal <= 500 },
  { key: "quick", people: 2, nights: 5, filter: (r) => clock(r) <= 25 },
]

/**
 * Weekly caps for two people and five dinners, in the edition's currency.
 * Like the ladder below, each amount was checked against 52 consecutive weeks:
 * the week has to land under it by the serving AND at the checkout (whole
 * packs), which is why they sit above what the cost per serving alone allows.
 */
export const BUDGETS: Record<Loc, { low: number; mid: number }> = {
  us: { low: 40, mid: 50 }, uk: { low: 15, mid: 25 }, au: { low: 60, mid: 75 },
  es: { low: 20, mid: 30 }, de: { low: 20, mid: 30 }, it: { low: 25, mid: 35 },
  nl: { low: 25, mid: 35 }, be: { low: 25, mid: 35 }, "be-fr": { low: 25, mid: 35 },
}

export type Meal = { day: number; slot: "lunch" | "dinner"; recipe: Recipe }
export type Plan = {
  meals: Meal[]
  people: number
  nights: number
  both: boolean
  /** Sum of the estimated per-serving cost × people. */
  total: number
  perServing: number
  budget?: number
  /**
   * The shop at the till (whole packs, pantry basics apart), where the edition
   * has a price table. With a budget, this figure is under the cap too.
   */
  ticket?: Ticket
  avg: { kcal: number; protein: number; minutes: number }
}

// ── deterministic randomness ────────────────────────────────────────────────

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
function rng(seed: number) {
  let a = seed
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function shuffled<T>(list: T[], seed: string): T[] {
  const r = rng(hash(seed))
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** ISO week of a date, as "2026-W49". */
export function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - day)
  const y = t.getUTCFullYear()
  const w = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7)
  return { year: y, week: w, label: `${y}-W${String(w).padStart(2, "0")}` }
}

// ── the picker ──────────────────────────────────────────────────────────────

function pick(pool: Recipe[], n: number, seed: string, taken: Set<string>, cap?: number): Recipe[] {
  const order = shuffled(pool, seed)
  const out: Recipe[] = []
  const stars = new Set<string>()
  const count = (k: "format" | "cuisine", v: string) => out.filter((r) => r[k] === v).length
  // Pass 1 is strict about variety, pass 2 relaxes formats, pass 3 takes anything left.
  for (const pass of [1, 2, 3]) {
    for (const r of order) {
      if (out.length >= n) break
      if (taken.has(r.id) || out.includes(r)) continue
      if (cap !== undefined && r.price > cap) continue
      if (pass < 3 && stars.has(r.star)) continue
      if (pass < 2 && (count("format", r.format) >= 1 || count("cuisine", r.cuisine) >= 3)) continue
      out.push(r)
      stars.add(r.star)
    }
  }
  return out
}

type PlanOpts = {
  people: number
  nights: number
  both?: boolean
  budget?: number
  filter?: (r: Recipe) => boolean
  /** Another ISO week than the current one ("2027-W03"): used to check a plan ahead of time. */
  week?: string
}

// A plan is asked for several times per render (metadata, page, index, sitemap)
// and never changes within its week.
const BUILT = new Map<string, Plan>()

export function buildPlan(loc: Loc, seedKey: string, opts: PlanOpts): Plan {
  const seed = `${loc}:${seedKey}:${opts.week ?? isoWeek().label}`
  const memo = `${seed}:${opts.people}:${opts.nights}:${opts.both ? 1 : 0}:${opts.budget ?? ""}`
  const hit = BUILT.get(memo)
  if (hit) return hit
  const plan = build(loc, seed, opts)
  if (BUILT.size > 600) BUILT.clear()
  BUILT.set(memo, plan)
  return plan
}

function build(loc: Loc, seed: string, opts: PlanOpts): Plan {
  const all = recipes(loc).filter(opts.filter ?? (() => true))
  const slots = opts.nights * (opts.both ? 2 : 1)
  // With a budget, no single dish may cost more than 1.2× the average the cap allows.
  const cap = opts.budget ? (opts.budget / (slots * opts.people)) * 1.2 : undefined
  const taken = new Set<string>()

  let dinners = pick(all.filter(isDinner), opts.nights, `${seed}:d`, taken, cap)
  if (dinners.length < opts.nights) dinners = pick(all, opts.nights, `${seed}:d`, taken, cap)
  dinners.forEach((r) => taken.add(r.id))
  const lunches = opts.both ? pick(all.filter(isLunch), opts.nights, `${seed}:l`, taken, cap) : []

  // Still over the cap? Swap the dearest dish for the cheapest unused one until it fits.
  const sum = (l: Recipe[]) => Math.round(l.reduce((s, r) => s + r.price, 0) * opts.people * 100) / 100
  // Where the ticket is known the pages say "under X", so landing exactly on the cap is not enough there.
  const strict = hasPriceTable(loc)
  const over = (n: number, cap: number) => (strict ? n >= cap : n > cap)
  if (opts.budget) {
    const cheap = [...all].sort((a, b) => a.price - b.price || a.id.localeCompare(b.id))
    for (let guard = 0; guard < 40 && over(sum([...dinners, ...lunches]), opts.budget); guard++) {
      const list = dinners
      const dearest = list.reduce((m, r) => (r.price > m.price ? r : m), list[0])
      const swap = cheap.find((r) => !list.includes(r) && !lunches.includes(r) && isDinner(r) && r.price < dearest.price)
      if (!swap) break
      list[list.indexOf(dearest)] = swap
    }
  }

  // Where the edition has a price table, the budget is money spent in a shop:
  // the ticket (whole packs) has to fit as well, not only the cost by the
  // serving. Each round makes the one swap that lowers the ticket most while
  // keeping the main ingredients distinct.
  if (opts.budget && hasPriceTable(loc)) {
    const budget = opts.budget
    const order = shuffled(all, `${seed}:fit`)
    const till = () => ticket(loc, [...dinners, ...lunches], opts.people)!.total
    for (let guard = 0; guard < 60; guard++) {
      const current = till()
      if (current < budget && sum([...dinners, ...lunches]) < budget) break
      let best: { list: Recipe[]; i: number; r: Recipe; t: number } | undefined
      for (const [list, fits] of [[dinners, isDinner], [lunches, isLunch]] as const) {
        for (let i = 0; i < list.length; i++) {
          const old = list[i]
          const stars = new Set([...dinners, ...lunches].filter((r) => r !== old).map((r) => r.star))
          for (const r of order) {
            if (!fits(r) || dinners.includes(r) || lunches.includes(r) || stars.has(r.star)) continue
            list[i] = r
            const t = till()
            const s = sum([...dinners, ...lunches])
            list[i] = old
            // A week whose ticket already fits but whose servings sit on the cap takes any swap that brings them under.
            const better = current >= budget ? t < current - 0.01 : t < budget
            if (s < budget && better && (!best || t < best.t)) best = { list, i, r, t }
          }
        }
      }
      if (!best) break
      best.list[best.i] = best.r
    }
  }

  const meals: Meal[] = []
  for (let d = 0; d < opts.nights; d++) {
    if (lunches[d]) meals.push({ day: d, slot: "lunch", recipe: lunches[d] })
    if (dinners[d]) meals.push({ day: d, slot: "dinner", recipe: dinners[d] })
  }
  const list = meals.map((m) => m.recipe)
  const total = sum(list)
  const n = Math.max(1, list.length)
  return {
    meals,
    people: opts.people,
    nights: opts.nights,
    both: !!opts.both,
    total,
    perServing: Math.round((total / (n * opts.people)) * 100) / 100,
    budget: opts.budget,
    ticket: ticket(loc, list, opts.people) ?? undefined,
    avg: {
      kcal: Math.round(list.reduce((s, r) => s + r.kcal, 0) / n),
      protein: Math.round(list.reduce((s, r) => s + r.protein, 0) / n),
      minutes: Math.round(list.reduce((s, r) => s + clock(r), 0) / n),
    },
  }
}

export function planFor(loc: Loc, key: PlanKey, week?: string): Plan {
  const def = PLAN_DEFS.find((d) => d.key === key)!
  const budget = def.budget ? BUDGETS[loc][def.budget] : undefined
  return buildPlan(loc, key, { people: def.people, nights: def.nights, both: def.both, budget, filter: def.filter, week })
}

/**
 * The week a supermarket page shows: five dinners for two on the edition's
 * everyday budget, seeded by the chain so each page gets its own menu.
 */
export function storePlan(loc: Loc, storeSlug: string, people = 2, week?: string): Plan {
  return buildPlan(loc, `store:${storeSlug}`, { people, nights: 5, budget: BUDGETS[loc].mid, week })
}

// ── the budget ladder ───────────────────────────────────────────────────────
// Weekly menus by amount × household × meals, per edition. The cap holds for
// both figures of a week: the cost by the serving and the ticket in whole
// packs. Every row was checked against 52 consecutive ISO weeks (60 for
// Spain) with this generator before it was listed; combinations a recipe book
// cannot keep under the cap are not here (five dinners for one person under
// 15 € failed twice in 60 weeks in Spain, for example). Re-check a row before
// changing its amount (and BUDGETS above, and after every new price table or
// recipe book): build each plan for 52 consecutive weeks with `budgetPlanFor(
// loc, row, "2027-W03")` and require `fitsBudget` on all of them.
//
// `id` seeds the menu and never changes. The URL slug and the texts of a row
// come from the edition's content module (lib/pick/i18n/pages), so a ladder
// only becomes pages once the copy of its language exists.

export type LadderRow = { id: string; people: number; nights: number; both: boolean; budget: number }
/** A ladder row with the slug its edition's copy gives it. */
export type BudgetPlan = LadderRow & { slug: string }

const row = (people: number, nights: number, both: boolean, budget: number, id?: string): LadderRow => ({
  id: id ?? `${both ? "b" : "d"}${nights}-p${people}-${budget}`, people, nights, both, budget,
})

// One amount per kind of week (household × days × meals) and edition, so the
// same kind of week can be linked across countries (hreflang). Order of the
// rows: one person (5 dinners; lunch and dinner), two people (7 dinners; lunch
// and dinner 5 days; lunch and dinner 7 days), four people (5 dinners; 7
// dinners; lunch and dinner 7 days). Five dinners for two are BUDGETS above.
const BUDGET_LADDER: Partial<Record<Loc, LadderRow[]>> = {
  // Spain went live first: its ids are the slugs the pages were published with.
  es: [
    row(1, 5, false, 20, "economico-20-euros-una-persona"),
    row(1, 5, true, 30, "comida-y-cena-30-euros-una-persona"),
    row(2, 7, false, 40, "7-cenas-40-euros"),
    row(2, 5, true, 50, "comida-y-cena-50-euros"),
    row(2, 7, true, 60, "7-dias-60-euros"),
    row(4, 5, false, 40, "economico-40-euros-4-personas"),
    row(4, 7, false, 60, "7-cenas-60-euros-4-personas"),
    row(4, 7, true, 100, "7-dias-100-euros-4-personas"),
  ],
  us: [
    row(1, 5, false, 40),
    row(1, 5, true, 70),
    row(2, 7, false, 60),
    row(2, 5, true, 80),
    row(2, 7, true, 100),
    row(4, 5, false, 60),
    row(4, 7, false, 75),
    row(4, 7, true, 150),
  ],
  uk: [
    row(1, 5, false, 20),
    row(1, 5, true, 25),
    row(2, 7, false, 25),
    row(2, 5, true, 30),
    row(2, 7, true, 40),
    row(4, 5, false, 25),
    row(4, 7, false, 30),
    row(4, 7, true, 50),
  ],
  au: [
    row(1, 5, false, 60),
    row(1, 5, true, 100),
    row(2, 7, false, 80),
    row(2, 5, true, 120),
    row(2, 7, true, 175),
    row(4, 5, false, 80),
    row(4, 7, false, 120),
    row(4, 7, true, 250),
  ],
  de: [
    row(1, 5, false, 20),
    row(1, 5, true, 30),
    row(2, 7, false, 25),
    row(2, 5, true, 30),
    row(2, 7, true, 40),
    row(4, 5, false, 25),
    row(4, 7, false, 30),
    row(4, 7, true, 60),
  ],
  it: [
    row(1, 5, false, 25),
    row(1, 5, true, 40),
    row(2, 7, false, 35),
    row(2, 5, true, 50),
    row(2, 7, true, 60),
    row(4, 5, false, 30),
    row(4, 7, false, 40),
    row(4, 7, true, 100),
  ],
  nl: [
    row(1, 5, false, 25),
    row(1, 5, true, 40),
    row(2, 7, false, 35),
    row(2, 5, true, 50),
    row(2, 7, true, 60),
    row(4, 5, false, 30),
    row(4, 7, false, 40),
    row(4, 7, true, 100),
  ],
  be: [
    row(1, 5, false, 25),
    row(1, 5, true, 45),
    row(2, 7, false, 35),
    row(2, 5, true, 40),
    row(2, 7, true, 60),
    row(4, 5, false, 30),
    row(4, 7, false, 40),
    row(4, 7, true, 80),
  ],
  "be-fr": [
    row(1, 5, false, 25),
    row(1, 5, true, 45),
    row(2, 7, false, 35),
    row(2, 5, true, 40),
    row(2, 7, true, 60),
    row(4, 5, false, 30),
    row(4, 7, false, 40),
    row(4, 7, true, 80),
  ],
}

export const budgetLadder = (loc: Loc): LadderRow[] => BUDGET_LADDER[loc] ?? []
export const ladderRow = row

export function budgetPlanFor(loc: Loc, b: LadderRow, week?: string): Plan {
  return buildPlan(loc, b.id, { people: b.people, nights: b.nights, both: b.both, budget: b.budget, week })
}

/** Does a plan with a cap really land under it, with every slot filled? */
export function fitsBudget(plan: Plan) {
  const slots = plan.nights * (plan.both ? 2 : 1)
  if (!plan.budget || plan.meals.length < slots) return false
  if (!plan.ticket) return plan.total <= plan.budget
  return plan.total < plan.budget && plan.ticket.total < plan.budget
}

/** The same dishes for another household size: the ticket is not linear, packs are packs. */
export function ticketFor(loc: Loc, plan: Plan, people: number) {
  return ticket(loc, plan.meals.map((m) => m.recipe), people)
}

/** A plan is only published when the book can actually fill it. */
export function planAvailable(loc: Loc, key: PlanKey) {
  const def = PLAN_DEFS.find((d) => d.key === key)!
  const pool = recipes(loc).filter(def.filter ?? (() => true))
  if (pool.filter(isDinner).length < def.nights * 4) return false
  // Where the ticket is known, a budget menu that does not fit its cap this week is not published.
  return def.budget && hasPriceTable(loc) ? fitsBudget(planFor(loc, key)) : true
}

export const planStores = (loc: Loc) => stores(loc)
export { ed }
