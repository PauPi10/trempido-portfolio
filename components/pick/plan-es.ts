// What the Spain edition adds to a weekly-plan page: the dated week, the
// ticket in whole packs for 1, 2 and 4 people, the intro of a supermarket
// page and the questions specific to that page. Everything is built from the
// page's own menu, so no two pages say the same.

import { groceryList, type Store } from "@/lib/pick/catalog"
import { dict, fill } from "@/lib/pick/i18n"
import { BUDGET_PAGE_ES, PLAN_ES, STORE_ES, STORE_OPENING_ES, weekRangeEs, type Faq } from "@/lib/pick/i18n/pages-es"
import { ticketFor, type BudgetPlan, type Plan } from "@/lib/pick/plans"
import { ed, moneyShort, type Loc } from "@/lib/pick/site"

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
/** "a, b y c" */
export const listEs = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`

export type PlanEs = {
  eyebrow: string
  /** Replaces the plan's lead (the main weekly menu states its dates). */
  lead?: string
  intro?: string
  faq: Faq[]
  /** The same dishes for 1, 2 and 4 people: ticket in whole packs and cost by the serving. */
  scale: { n: number; ticket: number; servings: number }[]
}

export function planEs(loc: Loc, plan: Plan, opts: { store?: Store; budget?: BudgetPlan; main?: boolean }): PlanEs | null {
  if (loc !== "es" || !plan.ticket) return null
  const t = dict("es")
  const money = ed(loc).money
  const range = weekRangeEs()
  const dishes = plan.meals.map((m) => m.recipe)
  const scale = [1, 2, 4].map((n) => ({
    n,
    ticket: ticketFor(loc, plan, n)!.total,
    servings: Math.round(plan.perServing * dishes.length * n * 100) / 100,
  }))
  const names = [...new Set(dishes.map((r) => lower(r.name)))]
  const faq: Faq[] = []
  let intro: string | undefined

  if (opts.store) {
    const s = opts.store
    const groups = groceryList(dishes, plan.people)
    const top = groups.reduce((m, g) => (g.items.length > m.items.length ? g : m), groups[0])
    const aisle = lower(t.plans.aisles[top.aisle as keyof typeof t.plans.aisles] ?? top.aisle)
    const ingredients = [...new Set(dishes.map((r) => lower(r.ingredients[0]?.name ?? "")).filter(Boolean))].slice(0, 4)
    const v = {
      store: s.name,
      dishes: listEs(names),
      lines: plan.ticket.lines,
      aisle,
      aisleCount: fill(t.plans.items, { n: top.items.length }),
      ticket: money(plan.ticket.total),
      ingredients: listEs(ingredients),
      t1: money(scale[0].ticket), t2: money(scale[1].ticket), t4: money(scale[2].ticket),
      s1: money(scale[0].servings), s2: money(scale[1].servings), s4: money(scale[2].servings),
    }
    intro = [STORE_OPENING_ES[s.slug], fill(STORE_ES.introMenu, v), fill(STORE_ES.introList, v)].filter(Boolean).join(" ")
    faq.push(
      { q: fill(STORE_ES.faqPrices, v), a: fill(STORE_ES.faqPricesA, v) },
      { q: fill(STORE_ES.faqShop, v), a: fill(STORE_ES.faqShopA, v) },
      { q: STORE_ES.faqPeople, a: fill(STORE_ES.faqPeopleA, v) },
    )
  }

  if (plan.budget && !opts.store) {
    const v = {
      budget: moneyShort(loc, plan.budget),
      total: money(plan.total),
      ticket: money(plan.ticket.total),
      staples: money(plan.ticket.staples),
      leftover: money(plan.ticket.leftover),
      people: plan.people,
      n: dishes.length,
    }
    faq.push({ q: fill(BUDGET_PAGE_ES.faqTill, v), a: fill(BUDGET_PAGE_ES.faqTillA, v) })
    if (plan.people === 1 && plan.ticket.total > plan.total) faq.push({ q: BUDGET_PAGE_ES.faqOne, a: fill(BUDGET_PAGE_ES.faqOneA, v) })
    if (plan.people >= 4) faq.push({ q: BUDGET_PAGE_ES.faqFamily, a: fill(BUDGET_PAGE_ES.faqFamilyA, v) })
    if (plan.both) faq.push({ q: BUDGET_PAGE_ES.faqLunch, a: fill(BUDGET_PAGE_ES.faqLunchA, v) })
  }

  return {
    eyebrow: fill(PLAN_ES.weekOf, { range }),
    lead: opts.main ? fill(PLAN_ES.weekLead, { range }) : undefined,
    intro,
    faq,
    scale,
  }
}
