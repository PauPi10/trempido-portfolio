// URL → page, for every edition. One resolver feeds the catch-all route, its
// static params, the metadata, the hreflang maps and the sitemap, so those
// five can never disagree about which pages exist.

import { isPublic, publicRecipes, recipe, stats, store, stores, type Recipe, type Store } from "./catalog"
import { hubByKey, hubBySlug, hubs, type Hub } from "./hubs"
import { dict, fill } from "./i18n"
import { FACT_DOCS, budgetHubUrl, factUrl, pagesOf, type BudgetText, type BudgetVars, type FactDoc } from "./i18n/pages"
import { BUDGETS, PLAN_DEFS, budgetLadder, budgetPlanFor, fitsBudget, planAvailable, type BudgetPlan, type LadderRow, type PlanKey } from "./plans"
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
  /** Editions with a content module: a weekly menu of the budget ladder (amount × household × meals). */
  | { type: "budget-plan"; plan: BudgetPlan; slug: string }
  /** Editions with a content module: the page that lists every budget menu with this week's figures. */
  | { type: "budget-hub" }
  /** Editions with a content module: pricing, how costs are estimated, what Pick is. */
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

// ── budget ladder and fact pages ────────────────────────────────────────────
// Both need the copy of the edition's language (lib/pick/i18n/pages). An
// edition without it has none of these pages: every function here answers
// "nothing" and the rest of the site carries on.

function budgetVars(loc: Loc, b: LadderRow): BudgetVars {
  const dishes = b.nights * (b.both ? 2 : 1)
  const servings = dishes * b.people
  return { amount: moneyShort(loc, b.budget), dishes, servings, perServing: moneyShort(loc, Math.round((b.budget / servings) * 100) / 100) }
}

/** The ladder rows of an edition that have a text in its language, with their slug. Not yet checked against this week. */
function ladderPages(loc: Loc): BudgetPlan[] {
  const c = pagesOf(loc)
  if (!c) return []
  return budgetLadder(loc).filter((b) => c.budget.text(b, budgetVars(loc, b))).map((b) => ({ ...b, slug: c.budget.slug(b) }))
}

/** Budget menus that land under their cap this week (a menu that does not fit is not published). */
export function budgetPlans(loc: Loc): BudgetPlan[] {
  return ladderPages(loc).filter((b) => fitsBudget(budgetPlanFor(loc, b)))
}

export function budgetPlanText(loc: Loc, b: LadderRow): BudgetText {
  return pagesOf(loc)!.budget.text(b, budgetVars(loc, b))!
}

export const hasBudgetHub = (loc: Loc) => ladderPages(loc).length > 0
export const budgetHubSlug = (loc: Loc) => pagesOf(loc)?.budget.hubSlug
export const factDocs = (loc: Loc): readonly FactDoc[] => (pagesOf(loc) ? FACT_DOCS : [])
export const factSlug = (loc: Loc, doc: FactDoc) => pagesOf(loc)!.facts.slugs[doc]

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
    if (hasBudgetHub(loc) && b === budgetHubSlug(loc)) return { type: "budget-hub" }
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
    const fact = factDocs(loc).find((d) => factSlug(loc, d) === a)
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
  if (hasBudgetHub(loc)) out.push([P, budgetHubSlug(loc)!])
  for (const b of budgetPlans(loc)) out.push([P, b.slug])
  for (const d of factDocs(loc)) out.push([factSlug(loc, d)])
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
    case "budget-plan": {
      // The same kind of week (household, days, meals) in another edition is the same page there,
      // with that country's amount. Ladders hold one amount per kind of week, so the match is unique.
      const p = page.plan
      each((l) => {
        if (l === loc) return url.plan(loc, page.slug)
        const twin = budgetPlans(l).find((x) => x.people === p.people && x.nights === p.nights && x.both === p.both)
        return twin ? url.plan(l, twin.slug) : undefined
      })
      break
    }
    case "budget-hub": each((l) => (hasBudgetHub(l) ? budgetHubUrl(l) : undefined)); break
    case "fact": each((l) => (factDocs(l).includes(page.doc) ? factUrl(l, page.doc) : undefined)); break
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
