// URL → page, for every edition. One resolver feeds the catch-all route, its
// static params, the metadata, the hreflang maps and the sitemap, so those
// five can never disagree about which pages exist.

import { isPublic, publicRecipes, recipe, stats, store, stores, type Recipe, type Store } from "./catalog"
import { hubByKey, hubBySlug, hubs, type Hub } from "./hubs"
import { dict, fill } from "./i18n"
import { BUDGET_ES, BUDGET_HUB_SLUG, FACT_DOCS, FACT_SLUGS, factUrl, type FactDoc } from "./i18n/pages-es"
import { BUDGETS, PLAN_DEFS, budgetLadder, budgetPlanFor, fitsBudget, planAvailable, type BudgetPlan, type PlanKey } from "./plans"
import { LOCS, ed, isPublished, langOf, moneyShort, seg, twinsOf, url, type Loc } from "./site"

export type LegalDoc = "privacy" | "terms" | "legal" | "support"
export const COMPARE_PAGES = ["mealime-alternative"] as const
export type ComparePage = (typeof COMPARE_PAGES)[number]
/** Editions that get the comparison pages (written in English). */
export const COMPARE_LOCS: Loc[] = ["us", "uk", "au"]

export type Page =
  | { type: "home" }
  | { type: "recipes" }
  | { type: "recipe"; recipe: Recipe }
  | { type: "ideas" }
  | { type: "hub"; hub: Hub }
  | { type: "plans" }
  | { type: "plan"; key: PlanKey; slug: string }
  | { type: "store-plan"; store: Store; slug: string }
  /** Spain only: a weekly menu of the budget ladder (amount × household × meals). */
  | { type: "budget-plan"; plan: BudgetPlan; slug: string }
  /** Spain only: the page that lists every budget menu with this week's figures. */
  | { type: "budget-hub" }
  /** Spain only: prices, how costs are estimated, what Pick is. */
  | { type: "fact"; doc: FactDoc }
  | { type: "compare"; page: ComparePage }
  | { type: "legal"; doc: LegalDoc }

const LEGAL_SLUGS: Partial<Record<Loc, Record<string, LegalDoc>>> = {
  us: { privacy: "privacy", terms: "terms", legal: "legal", support: "support" },
  es: { privacidad: "privacy", terminos: "terms", "aviso-legal": "legal" },
}

// ── weekly plans of an edition ──────────────────────────────────────────────

export function planSlug(loc: Loc, key: PlanKey) {
  const def = PLAN_DEFS.find((d) => d.key === key)!
  const t = dict(langOf(loc)).planDefs[key]
  return fill(t.slug, { b: def.budget ? BUDGETS[loc][def.budget] : "" })
}

export function planKeys(loc: Loc): PlanKey[] {
  return PLAN_DEFS.map((d) => d.key).filter((k) => planAvailable(loc, k))
}

/** Title, H1 and lead of a fixed plan, with the edition's budget filled in. */
export function planText(loc: Loc, key: PlanKey) {
  const def = PLAN_DEFS.find((d) => d.key === key)!
  const t = dict(langOf(loc)).planDefs[key]
  const vars = { price: def.budget ? moneyShort(loc, BUDGETS[loc][def.budget]) : "" }
  return { title: fill(t.title, vars), h1: fill(t.h1, vars), lead: fill(t.lead, vars) }
}

export function storePlanText(loc: Loc, s: Store) {
  const t = dict(langOf(loc)).planDefs.store
  const vars = { store: s.name }
  return { title: fill(t.title, vars), h1: fill(t.h1, vars), lead: fill(t.lead, vars) }
}

// ── Spain only, for now: budget ladder and fact pages ───────────────────────

/** Budget menus that land under their cap this week (a menu that does not fit is not published). */
export function budgetPlans(loc: Loc): BudgetPlan[] {
  return budgetLadder(loc).filter((b) => BUDGET_ES[b.slug] && fitsBudget(budgetPlanFor(loc, b)))
}

export function budgetPlanText(loc: Loc, b: BudgetPlan) {
  const t = BUDGET_ES[b.slug]
  return { title: t.title, h1: t.h1, lead: t.lead }
}

export const hasBudgetHub = (loc: Loc) => budgetLadder(loc).length > 0
export const factDocs = (loc: Loc): readonly FactDoc[] => (loc === "es" ? FACT_DOCS : [])

// ── resolve ─────────────────────────────────────────────────────────────────

export function resolve(loc: Loc, path: string[]): Page | null {
  // An edition that is not live yet only serves its legal documents.
  if (!isPublished(loc)) {
    const doc = path.length === 1 ? LEGAL_SLUGS[loc]?.[path[0]] : undefined
    return doc ? { type: "legal", doc } : null
  }
  if (path.length === 0) return { type: "home" }
  const [a, b, ...rest] = path
  if (rest.length) return null

  if (a === seg(loc, "recipes")) {
    if (!b) return { type: "recipes" }
    // Only the sample has pages; the rest of the book lives in the app.
    const r = recipe(loc, b)
    return r && isPublic(loc, r.id) ? { type: "recipe", recipe: r } : null
  }
  if (a === seg(loc, "ideas")) {
    if (!b) return { type: "ideas" }
    const h = hubBySlug(loc, b)
    return h ? { type: "hub", hub: h } : null
  }
  if (a === seg(loc, "plans")) {
    if (!b) return { type: "plans" }
    const key = planKeys(loc).find((k) => planSlug(loc, k) === b)
    if (key) return { type: "plan", key, slug: b }
    if (b === BUDGET_HUB_SLUG && hasBudgetHub(loc)) return { type: "budget-hub" }
    const ladder = budgetPlans(loc).find((x) => x.slug === b)
    if (ladder) return { type: "budget-plan", plan: ladder, slug: b }
    const s = store(loc, b)
    return s ? { type: "store-plan", store: s, slug: b } : null
  }
  if (a === seg(loc, "compare") && b && COMPARE_LOCS.includes(loc)) {
    return (COMPARE_PAGES as readonly string[]).includes(b) ? { type: "compare", page: b as ComparePage } : null
  }
  if (!b) {
    const doc = LEGAL_SLUGS[loc]?.[a]
    if (doc) return { type: "legal", doc }
    const fact = factDocs(loc).find((d) => FACT_SLUGS[d] === a)
    if (fact) return { type: "fact", doc: fact }
  }
  return null
}

/** Every path of an edition, for generateStaticParams and the sitemap. */
export function allPaths(loc: Loc): string[][] {
  const out: string[][] = [[]]
  const R = seg(loc, "recipes"), I = seg(loc, "ideas"), P = seg(loc, "plans")
  out.push([R], [I], [P])
  for (const r of publicRecipes(loc)) out.push([R, r.id])
  for (const h of hubs(loc)) out.push([I, h.slug])
  for (const k of planKeys(loc)) out.push([P, planSlug(loc, k)])
  if (hasBudgetHub(loc)) out.push([P, BUDGET_HUB_SLUG])
  for (const b of budgetPlans(loc)) out.push([P, b.slug])
  for (const d of factDocs(loc)) out.push([FACT_SLUGS[d]])
  for (const s of stores(loc)) out.push([P, s.slug])
  if (COMPARE_LOCS.includes(loc)) for (const c of COMPARE_PAGES) out.push([seg(loc, "compare"), c])
  for (const slug of Object.keys(LEGAL_SLUGS[loc] ?? {})) out.push([slug])
  return out
}

export const pathOf = (loc: Loc, path: string[]) => `${ed(loc).prefix}${path.length ? "/" + path.join("/") : ""}` || "/"

// ── the same page in other editions (hreflang + country switcher) ───────────

export function alternates(loc: Loc, page: Page): Partial<Record<Loc, string>> {
  const out: Partial<Record<Loc, string>> = {}
  const each = (f: (l: Loc) => string | undefined) => {
    for (const l of LOCS) {
      const p = f(l)
      if (p) out[l] = p
    }
  }
  switch (page.type) {
    case "home": each((l) => url.home(l)); break
    case "recipes": each((l) => url.section(l, "recipes")); break
    case "ideas": each((l) => url.section(l, "ideas")); break
    case "plans": each((l) => url.section(l, "plans")); break
    case "recipe":
      // Only the twin books share ids; everywhere else the dish is unique to its edition.
      for (const l of twinsOf(loc)) if (recipe(l, page.recipe.id) && isPublic(l, page.recipe.id)) out[l] = url.recipe(l, page.recipe.id)
      break
    case "hub": {
      const fixed = !page.hub.key.includes(":")
      each((l) => {
        if (!fixed && !twinsOf(loc).includes(l)) return undefined
        const h = hubByKey(l, page.hub.key)
        return h ? url.idea(l, h.slug) : undefined
      })
      break
    }
    case "plan": each((l) => (planKeys(l).includes(page.key) ? url.plan(l, planSlug(l, page.key)) : undefined)); break
    case "store-plan":
      // A chain's page is about one country's shoppers: the Aldi of the UK is not the Aldi of Spain.
      for (const l of LOCS) if (ed(l).market === ed(loc).market && store(l, page.store.slug)) out[l] = url.plan(l, page.store.slug)
      break
    // One country for now: no other edition has these pages, so they have no alternates.
    case "budget-plan": out[loc] = url.plan(loc, page.slug); break
    case "budget-hub": out[loc] = url.plan(loc, BUDGET_HUB_SLUG); break
    case "fact": out[loc] = factUrl(page.doc); break
    case "compare": for (const l of COMPARE_LOCS) out[l] = url.compare(l, page.page); break
    case "legal":
      if (page.doc === "support") out.us = "/support"
      else {
        out.us = `/${page.doc}`
        out.es = url.legal("es", page.doc)
      }
      break
  }
  return out
}

export { stats }
