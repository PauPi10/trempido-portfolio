// A weekly plan on the page: the table of dishes, the totals and the merged
// shopping list. Used by the plan pages and, in short form, by the landing.

import Link from "next/link"
import { clock, groceryList, isPublic, qtyLabel } from "@/lib/pick/catalog"
import { appStore } from "@/lib/pick/site"
import { fill } from "@/lib/pick/i18n"
import type { Plan } from "@/lib/pick/plans"
import { dishImg, ed, moneyShort, url, type Loc } from "@/lib/pick/site"
import { T } from "./chrome"

/** A dish links to its page when it has one, and to the App Store when the recipe only lives in the app. */
export const dishHref = (loc: Loc, id: string) => (isPublic(loc, id) ? url.recipe(loc, id) : appStore(loc, `${loc}-dish`))

export const peopleLabel = (loc: Loc, n: number) => {
  const t = T(loc)
  return n === 1 ? t.plans.people1 : fill(t.plans.peopleN, { n })
}

export function WeekTable({ loc, plan, compact = false }: { loc: Loc; plan: Plan; compact?: boolean }) {
  const t = T(loc)
  const days = [...new Set(plan.meals.map((m) => m.day))]
  return (
    <ol className={`pp-week ${compact ? "pp-week--compact" : ""}`}>
      {days.map((d) => (
        <li key={d} className="pp-week__day">
          <span className="pp-week__name">{compact ? t.plans.daysShort[d] : t.plans.days[d]}</span>
          <div className="pp-week__meals">
            {plan.meals.filter((m) => m.day === d).map((m) => (
              <Link key={m.slot} href={dishHref(loc, m.recipe.id)} className="pp-meal">
                <img src={dishImg(m.recipe.id, 320)} alt="" width={72} height={72} loading="lazy" />
                <span className="pp-meal__body">
                  {plan.both && <em>{m.slot === "lunch" ? t.plans.lunch : t.plans.dinner}</em>}
                  <strong>{m.recipe.name}</strong>
                  <span>
                    {clock(m.recipe)} {t.recipe.min} · {m.recipe.kcal} kcal · {m.recipe.protein} g {(ed(loc).lang === "de" ? t.recipe.protein : t.recipe.protein.toLowerCase())}
                  </span>
                </span>
                <span className="pp-meal__price">
                  {ed(loc).money(m.recipe.price * plan.people)}
                  <small>{ed(loc).money(m.recipe.price)} {t.plans.perServing}</small>
                </span>
              </Link>
            ))}
          </div>
        </li>
      ))}
    </ol>
  )
}

/**
 * The week as photo cards, one per dish: the main view of a plan page. With
 * lunch and dinner the days become rows of two.
 */
export function WeekBoard({ loc, plan, eager = 0 }: { loc: Loc; plan: Plan; eager?: number }) {
  const t = T(loc)
  const days = [...new Set(plan.meals.map((m) => m.day))]
  let seen = 0
  return (
    <ol className={`wk ${plan.both ? "wk--both" : ""} ${days.length > 5 ? "wk--long" : ""}`}>
      {days.map((d) => (
        <li key={d} className="wk__day">
          <span className="wk__name">{t.plans.days[d]}</span>
          {plan.meals.filter((m) => m.day === d).map((m) => (
            <Link key={m.slot} href={dishHref(loc, m.recipe.id)} className="wk__card">
              <span className="wk__photo">
                <img
                  src={dishImg(m.recipe.id, 320)}
                  srcSet={`${dishImg(m.recipe.id, 320)} 320w, ${dishImg(m.recipe.id, 640)} 640w`}
                  sizes="(max-width: 760px) 96px, 220px"
                  alt={m.recipe.name}
                  width={320}
                  height={320}
                  loading={seen++ < eager ? "eager" : "lazy"}
                  decoding="async"
                />
                <span className="wk__price">{ed(loc).money(m.recipe.price * plan.people)}</span>
              </span>
              <span className="wk__body">
                {plan.both && <em>{m.slot === "lunch" ? t.plans.lunch : t.plans.dinner}</em>}
                <strong>{m.recipe.name}</strong>
                <span className="wk__meta">
                  <b>{clock(m.recipe)} {t.recipe.min}</b>
                  <b>{m.recipe.kcal} kcal</b>
                  <b>{m.recipe.protein} g {(ed(loc).lang === "de" ? t.recipe.protein : t.recipe.protein.toLowerCase())}</b>
                </span>
                <small>{ed(loc).money(m.recipe.price)} {t.plans.perServing}</small>
              </span>
            </Link>
          ))}
        </li>
      ))}
    </ol>
  )
}

/**
 * The totals band. Where the edition has the app's price table the big number
 * is the ticket (whole packs, what you pay at the till), like in the app;
 * elsewhere it is the cost of the servings.
 */
export function WeekTotals({ loc, plan, ticketLabel }: { loc: Loc; plan: Plan; ticketLabel?: string }) {
  const t = T(loc)
  const ticket = ticketLabel && plan.ticket ? plan.ticket.total : undefined
  return (
    <ul className="pp-totals">
      <li className="pp-totals__main">
        <span>{ticket !== undefined ? ticketLabel : t.plans.total}</span>
        <strong>{ed(loc).money(ticket ?? plan.total)}</strong>
        <em>
          {peopleLabel(loc, plan.people)}
          {/* The budget is only quoted when this week really lands under it. */}
          {plan.budget && (ticket ?? plan.total) <= plan.budget && plan.total <= plan.budget
            ? ` · ${fill(t.plans.budgetOf, { price: moneyShort(loc, plan.budget) })}`
            : ""}
        </em>
      </li>
      <li><strong>{ed(loc).money(plan.perServing)}</strong><span>{t.plans.perServing}</span></li>
      <li><strong>{plan.avg.kcal}</strong><span>{t.plans.avgKcal}</span></li>
      <li><strong>{plan.avg.protein} g</strong><span>{t.plans.avgProtein}</span></li>
      <li><strong>{plan.avg.minutes} {t.recipe.min}</strong><span>{t.plans.avgTime}</span></li>
    </ul>
  )
}

export function ShoppingList({ loc, plan }: { loc: Loc; plan: Plan }) {
  const t = T(loc)
  const groups = groceryList(plan.meals.map((m) => m.recipe), plan.people)
  return (
    <div className="pp-list">
      {groups.map((g) => (
        <section key={g.aisle} className="pp-list__aisle">
          <h3>
            {t.plans.aisles[g.aisle as keyof typeof t.plans.aisles] ?? g.aisle}
            <em>{g.items.length}</em>
          </h3>
          <ul>
            {g.items.map((it) => (
              <li key={it.name + it.unit}>
                <span aria-hidden="true">{it.emoji}</span>
                <span>{it.name}</span>
                <span>{qtyLabel(it.qty, it.unit)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

/** The week as photo cards, the way the app shows today's dish. */
export function DayCards({ loc, plan }: { loc: Loc; plan: Plan }) {
  const t = T(loc)
  return (
    <ol className="w-cards">
      {plan.meals.filter((m) => m.slot === "dinner" || !plan.both).map((m) => (
        <li key={m.slot + m.recipe.id}>
          <Link href={dishHref(loc, m.recipe.id)}>
            <img src={dishImg(m.recipe.id, 640)} alt={m.recipe.name} width={640} height={640} loading="lazy" />
            <span className="w-cards__day">{t.plans.days[m.day]}</span>
            <span className="w-cards__body">
              <strong>{m.recipe.name}</strong>
              <span>
                <b>{clock(m.recipe)} {t.recipe.min}</b>
                <b>{m.recipe.kcal} kcal</b>
                <b>{ed(loc).money(m.recipe.price * plan.people)}</b>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  )
}
