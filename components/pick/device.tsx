// The app, on screen. The plan screen is rebuilt in HTML to match the real
// one (greeting, cost ring, today's dish as a photo card, the rest of the week
// in rows), fed by the edition's own recipe book.

import { clock, groceryList, qtyLabel, stores, type Recipe } from "@/lib/pick/catalog"
import { fill } from "@/lib/pick/i18n"
import { EXTRA } from "@/lib/pick/i18n/extra"
import type { Plan } from "@/lib/pick/plans"
import { dishImg, ed, moneyShort, storeLogo, type Loc } from "@/lib/pick/site"
import { T } from "./chrome"
import { IconCheck } from "./icons"

const X = (loc: Loc) => EXTRA[ed(loc).lang]
const vibeOf = (loc: Loc, r: Recipe) => {
  const t = T(loc)
  return t.labels.vibes[r.vibe as keyof typeof t.labels.vibes] ?? r.vibe
}

export function Phone({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`d-phone ${className}`}>
      <div className="d-phone__island" aria-hidden="true" />
      <div className="d-phone__screen">{children}</div>
    </div>
  )
}

/** The plan tab: what you see when you open Pick. */
export function PlanScreen({ loc, plan, budget, store }: { loc: Loc; plan: Plan; budget: number; store: { name: string; logo: string } }) {
  const t = T(loc)
  const x = X(loc)
  const pct = Math.min(100, Math.round((plan.total / budget) * 100))
  const dinners = plan.meals.filter((m) => m.slot === "dinner")
  const [first, ...rest] = dinners
  const items = groceryList(plan.meals.map((m) => m.recipe), plan.people).reduce((s, g) => s + g.items.length, 0)
  return (
    <div className="d-plan">
      <div className="d-plan__top">
        <div>
          <span className="d-kicker">{x.greeting}</span>
          <strong className="d-plan__chef">{x.chef}</strong>
        </div>
        <span className="d-store">
          <img src={storeLogo(store.logo)} alt="" width={22} height={22} />
          {store.name}
        </span>
      </div>
      <div className="d-plan__cards">
        <div className="d-cost">
          <span className="d-ring" style={{ ["--pct" as string]: pct }}><b>{pct}%</b></span>
          <span>
            <em>{x.approx}</em>
            <strong>{ed(loc).money(plan.total)}</strong>
            <small>{fill(x.of, { price: moneyShort(loc, budget) })}</small>
          </span>
        </div>
        <div className="d-shop">
          <strong>{x.shop}</strong>
          <small>{fill(x.toBuy, { n: items })}</small>
          <i />
        </div>
      </div>
      <div className="d-today">
        <img src={dishImg(first.recipe.id, 640)} alt="" width={300} height={300} />
        <span className="d-today__day">{t.plans.days[first.day]}</span>
        <div className="d-today__body">
          <strong>{first.recipe.name}</strong>
          <span>
            <b>{clock(first.recipe)} {t.recipe.min}</b>
            <b>{ed(loc).money(first.recipe.price * plan.people)}</b>
          </span>
        </div>
      </div>
      <span className="d-rest">{x.rest}</span>
      {rest.slice(0, 3).map((m) => (
        <div className="d-row" key={m.recipe.id}>
          <span className="d-row__day">{t.plans.daysShort[m.day]}</span>
          <img src={dishImg(m.recipe.id, 320)} alt="" width={64} height={64} />
          <span className="d-row__body">
            <strong>{m.recipe.name}</strong>
            <small>{clock(m.recipe)} {t.recipe.min}</small>
            <em>{vibeOf(loc, m.recipe)}</em>
          </span>
          <b>{ed(loc).money(m.recipe.price * plan.people)}</b>
        </div>
      ))}
    </div>
  )
}

/** The recipe screen: photo, macros, ingredients. */
export function RecipeScreen({ loc, recipe }: { loc: Loc; recipe: Recipe }) {
  const t = T(loc)
  const macros: [string, string][] = [
    [`${recipe.kcal}`, "kcal"],
    [`${clock(recipe)}m`, t.recipe.time],
    [`${recipe.carbs}g`, t.recipe.carbs],
    [`${recipe.protein}g`, t.recipe.protein],
  ]
  return (
    <div className="d-recipe">
      <div className="d-recipe__hero">
        <img src={dishImg(recipe.id, 640)} alt="" width={300} height={220} loading="lazy" />
        <strong>{recipe.name}</strong>
      </div>
      <div className="d-macros">
        {macros.map(([v, k]) => (
          <span key={k}><strong>{v}</strong><em>{k}</em></span>
        ))}
      </div>
      <span className="d-recipe__h">{t.recipe.ingredients}</span>
      <div className="d-ings">
        {recipe.ingredients.slice(0, 5).map((it) => (
          <div key={it.name + it.unit}>
            <span aria-hidden="true">{it.emoji}</span>
            <strong>{it.name}</strong>
            <small>{qtyLabel(it.qty, it.unit)}</small>
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * The shopping ticket, the way the app prints it: a paper receipt. On the web
 * the lines are the dishes of the week (the app's own ticket lists every
 * product, pack by pack).
 */
export function Ticket({ loc, plan, className = "", limit = 7 }: { loc: Loc; plan: Plan; className?: string; limit?: number }) {
  const t = T(loc)
  const x = X(loc)
  const people = plan.people === 1 ? t.plans.people1 : fill(t.plans.peopleN, { n: plan.people })
  return (
    <div className={`d-ticket ${className}`}>
      <div className="d-ticket__head">
        <strong>PICK</strong>
        <span>{fill(x.ticketHead, { people })}</span>
      </div>
      <ul>
        {plan.meals.slice(0, limit).map((m) => (
          <li key={m.slot + m.recipe.id}>
            <span className="d-ticket__box"><IconCheck size={11} /></span>
            <span>{m.recipe.name}</span>
            <b>{ed(loc).money(m.recipe.price * plan.people)}</b>
          </li>
        ))}
      </ul>
      <div className="d-ticket__total">
        <span>{x.ticketTotal}</span>
        <b>{ed(loc).money(plan.total)}</b>
      </div>
      <p>{x.ticketNote}</p>
      <div className="d-ticket__bars" aria-hidden="true" />
      <em>{x.thanks}</em>
    </div>
  )
}

/** The plan of the page, on the phone: what this exact week looks like in the app. */
export function PlanStage({ loc, plan, store }: { loc: Loc; plan: Plan; store?: { name: string; logo: string } }) {
  const x = X(loc)
  // A week without a cap is shown against a round budget just above its total.
  const budget = plan.budget ?? Math.ceil((plan.total * 1.12) / 5) * 5
  return (
    <div className="ph-stage" aria-hidden="true">
      <span className="ph-blob" />
      <Phone>
        <PlanScreen loc={loc} plan={plan} budget={budget} store={store ?? stores(loc)[0]} />
      </Phone>
      <span className="h-sticker ph-sticker"><IconCheck size={16} /> {x.heroTag}</span>
    </div>
  )
}

