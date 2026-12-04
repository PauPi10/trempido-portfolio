// What an edition with a content module (lib/pick/i18n/pages) adds to a
// weekly-plan page: the dated week, the ticket in whole packs for 1, 2 and 4
// people, the intro of a supermarket page and the questions specific to that
// page. Everything is built from the page's own menu, so no two pages say the
// same. Editions without the module get null and keep the plain page.

import { groceryList, stores, type Store } from "@/lib/pick/catalog"
import { dict, fill } from "@/lib/pick/i18n"
import { pagesOf, type Faq } from "@/lib/pick/i18n/pages"
import { ticketFor, type LadderRow, type Plan } from "@/lib/pick/plans"
import { ed, langOf, moneyShort, type Loc } from "@/lib/pick/site"

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export type PlanExtra = {
  eyebrow: string
  /** Replaces the plan's lead (the main weekly menu states its dates). */
  lead?: string
  intro?: string
  faq: Faq[]
  /** The same dishes for 1, 2 and 4 people: ticket in whole packs and cost by the serving. */
  scale: { n: number; ticket: number; servings: number }[]
}

export function planExtra(loc: Loc, plan: Plan, opts: { store?: Store; budget?: LadderRow; main?: boolean }): PlanExtra | null {
  const c = pagesOf(loc)
  if (!c || !plan.ticket) return null
  const t = dict(langOf(loc))
  const money = ed(loc).money
  const range = c.format.weekRange()
  const dishes = plan.meals.map((m) => m.recipe)
  const scale = [1, 2, 4].map((n) => ({
    n,
    ticket: ticketFor(loc, plan, n)!.total,
    servings: Math.round(plan.perServing * dishes.length * n * 100) / 100,
  }))
  const names = [...new Set(dishes.map((r) => c.format.dish(r.name)))]
  const faq: Faq[] = []
  let intro: string | undefined

  if (opts.store) {
    const s = opts.store
    const groups = groceryList(dishes, plan.people)
    const top = groups.reduce((m, g) => (g.items.length > m.items.length ? g : m), groups[0])
    // German nouns keep their capital even in the middle of a sentence.
    const aisleName = t.plans.aisles[top.aisle as keyof typeof t.plans.aisles] ?? top.aisle
    const aisle = langOf(loc) === "de" ? aisleName : lower(aisleName)
    const ingredients = [...new Set(dishes.map((r) => r.ingredients[0]?.name ?? "").filter(Boolean).map(c.format.ingredient))].slice(0, 4)
    const v = {
      store: s.name,
      country: ed(loc).country,
      people: plan.people === 1 ? t.plans.people1 : fill(t.plans.peopleN, { n: plan.people }),
      dishes: c.format.list(names),
      lines: plan.ticket.lines,
      aisle,
      aisleCount: fill(t.plans.items, { n: top.items.length }),
      ticket: money(plan.ticket.total),
      ingredients: c.format.list(ingredients),
      t1: money(scale[0].ticket), t2: money(scale[1].ticket), t4: money(scale[2].ticket),
      s1: money(scale[0].servings), s2: money(scale[1].servings), s4: money(scale[2].servings),
    }
    const index = stores(loc).findIndex((x) => x.slug === s.slug)
    intro = [c.store.opening(s, Math.max(0, index), loc), fill(c.store.introMenu, v), fill(c.store.introList, v)].filter(Boolean).join(" ")
    faq.push(
      { q: fill(c.store.faqPrices, v), a: fill(c.store.faqPricesA, v) },
      { q: fill(c.store.faqShop, v), a: fill(c.store.faqShopA, v) },
      { q: fill(c.store.faqPeople, v), a: fill(c.store.faqPeopleA, v) },
    )
  }

  if (plan.budget && !opts.store) {
    const b = c.budget.page
    const v = {
      budget: moneyShort(loc, plan.budget),
      total: money(plan.total),
      ticket: money(plan.ticket.total),
      staples: money(plan.ticket.staples),
      leftover: money(plan.ticket.leftover),
      people: plan.people,
      n: dishes.length,
    }
    faq.push({ q: fill(b.faqTill, v), a: fill(b.faqTillA, v) })
    if (plan.people === 1 && plan.ticket.total > plan.total) faq.push({ q: fill(b.faqOne, v), a: fill(b.faqOneA, v) })
    if (plan.people >= 4) faq.push({ q: fill(b.faqFamily, v), a: fill(b.faqFamilyA, v) })
    if (plan.both) faq.push({ q: fill(b.faqLunch, v), a: fill(b.faqLunchA, v) })
  }

  return {
    eyebrow: fill(c.plan.weekOf, { range }),
    lead: opts.main ? fill(c.plan.weekLead, { range }) : undefined,
    intro,
    faq,
    scale,
  }
}
