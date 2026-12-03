// The inner pages of every edition: recipe book, recipe, meal ideas, hub,
// weekly plans. The landing lives in home.tsx.

import Link from "next/link"
import { clock, isPublic, publicRecipes, qtyLabel, recipes, related, stats, stores, type Recipe, type Store } from "@/lib/pick/catalog"
import { EXTRA } from "@/lib/pick/i18n/extra"
import { hubs, hubsOf, type Hub } from "@/lib/pick/hubs"
import { fill } from "@/lib/pick/i18n"
import { FACT_DOCS, budgetHubUrl, factUrl, pagesOf } from "@/lib/pick/i18n/pages"
import { budgetPlanFor, buildPlan, isoWeek, planFor, storePlan, type BudgetPlan, type Plan, type PlanKey } from "@/lib/pick/plans"
import { budgetPlans, budgetPlanText, hasBudgetHub, planKeys, planSlug, planText, storePlanText } from "@/lib/pick/route"
import { SITE, abs, dishImg, ed, moneyShort, url, type Loc } from "@/lib/pick/site"
import { AppCallout, CtaBanner, CtaBlock, HeadPhotos, HubGroups, HubLinks, MoreInApp, PageHead, RecipeGrid, Shell, StoreWall, T } from "./chrome"
import { IconArrow, IconCheck, IconLock } from "./icons"
import { faqLd, itemListLd, JsonLd } from "./jsonld"
import { PlanStage, Ticket } from "./device"
import { planExtra } from "./plan-extra"
import { ShoppingList, WeekBoard, WeekTotals, peopleLabel } from "./week"

type Same = Partial<Record<Loc, string>>
const vars = (loc: Loc) => ({ country: ed(loc).country, n: stats(loc).count })
export const featuredHubs = (loc: Loc) => {
  const all = hubs(loc)
  return ["under-30", "cheap", "vegetarian", "quick"].map((k) => all.find((h) => h.key === k)).filter((h): h is Hub => !!h)
}

// ── recipe book ─────────────────────────────────────────────────────────────

export function RecipeIndexPage({ loc, same }: { loc: Loc; same: Same }) {
  const t = T(loc)
  const x = EXTRA[ed(loc).lang]
  const lang = ed(loc).lang
  const sample = [...publicRecipes(loc)].sort((a, b) => a.name.localeCompare(b.name, lang))
  const v = vars(loc)
  return (
    <Shell loc={loc} ct="recipes" same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[{ name: t.crumbs.home, path: url.home(loc) }, { name: t.nav.recipes, path: "" }]}
        eyebrow={ed(loc).label}
        title={fill(t.recipe.indexH1, v)}
        lead={fill(t.recipe.indexLead, v)}
        variant="photos"
        aside={<HeadPhotos ids={sample.slice(0, 3).map((r) => r.id)} sticker={{ value: String(v.n), label: t.ideas.count }} />}
      />
      <JsonLd data={itemListLd(fill(t.recipe.indexH1, v), sample.map((r) => url.recipe(loc, r.id)))} />
      <section className="p-section">
        <div className="p-wrap">
          <h2 className="p-vh">{t.nav.recipes}</h2>
          <p className="pp-samplenote">{fill(x.sampleNote, { n: sample.length, total: v.n })}</p>
          <RecipeGrid loc={loc} recipes={sample} priorityCount={6} />
          <MoreInApp loc={loc} ct="recipes-more" n={v.n - sample.length} />
        </div>
      </section>
      <section className="p-section pl-band">
        <div className="p-wrap">
          <h2 className="p-h2 pl-bandtitle">{t.recipe.browse}</h2>
          <HubGroups loc={loc} hubs={hubs(loc)} />
        </div>
      </section>
      <CtaBanner loc={loc} ct="recipes" dishes={sample.slice(0, 3).map((r) => r.id)} />
    </Shell>
  )
}

// ── one recipe ──────────────────────────────────────────────────────────────

export function recipeIntro(loc: Loc, r: Recipe) {
  const t = T(loc)
  const s = stats(loc)
  const compare = Math.abs(r.price - s.avgPrice) < 0.15 ? t.recipe.same : r.price < s.avgPrice ? t.recipe.cheaper : t.recipe.dearer
  return fill(t.recipe.intro, {
    name: r.name,
    minutes: clock(r),
    price: ed(loc).money(r.price),
    compare,
    avg: ed(loc).money(s.avgPrice),
    kcal: r.kcal,
    protein: r.protein,
  })
}

const DIET_SCHEMA: Record<string, string> = {
  vegan: "https://schema.org/VeganDiet",
  vegetarian: "https://schema.org/VegetarianDiet",
}

export function RecipePage({ loc, recipe: r, same }: { loc: Loc; recipe: Recipe; same: Same }) {
  const t = T(loc)
  const x = EXTRA[ed(loc).lang]
  const intro = recipeIntro(loc, r)
  const mine = hubsOf(loc, r).slice(0, 10)
  const more = related(loc, r, 6)
  const mealLabel = r.meal === "comida" ? t.recipe.lunch : r.meal === "cena" ? t.recipe.dinner : t.recipe.lunchOrDinner
  const vibe = t.labels.vibes[r.vibe as keyof typeof t.labels.vibes] ?? r.vibe
  const planLinks = planKeys(loc).filter((k) => ["week", "budget", "quick", "vegetarian", "family"].includes(k)).slice(0, 4)

  const ld = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: r.name,
    image: [abs(dishImg(r.id, 640))],
    description: intro,
    inLanguage: ed(loc).hreflang,
    url: abs(url.recipe(loc, r.id)),
    mainEntityOfPage: abs(url.recipe(loc, r.id)),
    author: { "@type": "Organization", "@id": `${SITE.origin}/#organization`, name: SITE.name, url: SITE.origin },
    recipeCategory: mealLabel,
    recipeCuisine: r.cuisine,
    keywords: [vibe, ...r.dietary.map((d) => t.labels.diets[d as keyof typeof t.labels.diets] ?? d)].join(", "),
    totalTime: `PT${clock(r)}M`,
    recipeYield: "1",
    ...(r.dietary.some((d) => DIET_SCHEMA[d]) ? { suitableForDiet: r.dietary.map((d) => DIET_SCHEMA[d]).filter(Boolean) } : {}),
    estimatedCost: { "@type": "MonetaryAmount", currency: ed(loc).currency, value: r.price },
    recipeIngredient: r.ingredients.map((i) => `${qtyLabel(i.qty, i.unit)} ${i.name}`),
    // Structured data only describes what the page shows: the first step. The
    // rest of the method is in the app, and the markup says so instead of
    // passing one step off as the whole recipe (schema.org's gated-content
    // properties; ".pp-locked" is the block that stands in for the missing steps).
    recipeInstructions: [{ "@type": "HowToStep", position: 1, text: r.instructions[0] }],
    ...(r.instructions.length > 1
      ? {
          isAccessibleForFree: false,
          hasPart: { "@type": "WebPageElement", isAccessibleForFree: false, cssSelector: ".pp-locked" },
        }
      : {}),
    nutrition: {
      "@type": "NutritionInformation",
      calories: `${r.kcal} kcal`,
      proteinContent: `${r.protein} g`,
      carbohydrateContent: `${r.carbs} g`,
      fatContent: `${r.fats} g`,
      servingSize: "1",
    },
  }

  return (
    <Shell loc={loc} ct="recipe" same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[
          { name: t.crumbs.home, path: url.home(loc) },
          { name: t.nav.recipes, path: url.section(loc, "recipes") },
          { name: r.name, path: "" },
        ]}
        eyebrow={`${mealLabel} · ${vibe}`}
        title={r.name}
        lead={intro}
        variant="recipe"
        aside={
          <figure className="rc-photo">
            <img
              src={dishImg(r.id, 640)}
              srcSet={`${dishImg(r.id, 320)} 320w, ${dishImg(r.id, 640)} 640w`}
              sizes="(max-width: 980px) 92vw, 480px"
              alt={r.name}
              width={640}
              height={640}
              fetchPriority="high"
            />
            <span className="rc-photo__tag rc-photo__tag--a" aria-hidden="true">{clock(r)} {t.recipe.min}</span>
            <span className="rc-photo__tag rc-photo__tag--b" aria-hidden="true">{ed(loc).money(r.price)}</span>
          </figure>
        }
      >
        <ul className="p-facts rc-facts">
          <li><strong>{clock(r)} {t.recipe.min}</strong><span>{t.recipe.time}</span></li>
          <li><strong>{ed(loc).money(r.price)}</strong><span>{t.recipe.cost}</span></li>
          <li><strong>{r.kcal}</strong><span>{t.recipe.kcal}</span></li>
          <li><strong>{r.protein} g</strong><span>{t.recipe.protein}</span></li>
          <li><strong>{r.carbs} g</strong><span>{t.recipe.carbs}</span></li>
          <li><strong>{r.fats} g</strong><span>{t.recipe.fats}</span></li>
        </ul>
        <p className="p-fineprint rc-costnote">{fill(t.recipe.costNote, vars(loc))}</p>
      </PageHead>
      <JsonLd data={ld} />

      <section className="p-section rc-main">
        <div className="p-wrap">
          <div className="rc-grid">
            <div className="rc-col">
              <h2 className="p-subhead">{t.recipe.ingredients}</h2>
              <p className="p-fineprint rc-servings">{t.recipe.servings}</p>
              <ul className="p-ing">
                {r.ingredients.map((i) => (
                  <li key={i.name + i.unit}>
                    <span className="p-ing__emoji" aria-hidden="true">{i.emoji}</span>
                    <span className="p-ing__name">{i.name}</span>
                    <span className="p-ing__aisle">{t.plans.aisles[i.category as keyof typeof t.plans.aisles] ?? i.category}</span>
                    <span className="p-ing__qty">{qtyLabel(i.qty, i.unit)}</span>
                  </li>
                ))}
              </ul>

              <h2 className="p-subhead">{t.recipe.youNeed}</h2>
              <div className="p-tags">
                {r.appliances.map((a) => (
                  <span className="p-pill" key={a}>{t.labels.appliances[a as keyof typeof t.labels.appliances] ?? a}</span>
                ))}
                {r.dietary.map((d) => (
                  <span className="p-pill p-pill--good" key={d}>
                    <IconCheck size={14} /> {t.labels.diets[d as keyof typeof t.labels.diets] ?? d}
                  </span>
                ))}
                {r.allergens.map((a) => (
                  <span className="p-pill p-pill--warn" key={a}>
                    {t.recipe.contains}{ed(loc).lang === "fr" ? "\u00a0: " : ": "}{t.labels.allergens[a as keyof typeof t.labels.allergens] ?? a}
                  </span>
                ))}
              </div>
              <p className="p-fineprint">{t.recipe.allergenNote} {t.recipe.photoNote}</p>
            </div>

            <div className="rc-col">
              <h2 className="p-subhead">{t.recipe.method}</h2>
              <ol className="p-steps">
                <li>{r.instructions[0]}</li>
              </ol>
              {r.instructions.length > 1 && (
                <aside className="pp-locked">
                  <ol className="p-steps" aria-hidden="true" start={2}>
                    {r.instructions.slice(1, 4).map((_, i) => (
                      <li key={i}><span /><span /></li>
                    ))}
                  </ol>
                  <div className="pp-locked__card">
                    <span className="pp-locked__icon"><IconLock size={20} /></span>
                    <strong>{x.lockedTitle}</strong>
                    <em>{fill(x.stepsLeft, { n: r.instructions.length - 1 })}</em>
                    <p>{x.lockedBody}</p>
                    <CtaBlock loc={loc} ct="recipe-locked" center />
                  </div>
                </aside>
              )}
            </div>
          </div>

          {(mine.length > 0 || planLinks.length > 0) && (
            <div className="rc-links">
              {mine.length > 0 && (
                <div>
                  <h2 className="p-subhead">{t.recipe.alsoIn}</h2>
                  <HubLinks loc={loc} hubs={mine} />
                </div>
              )}
              {planLinks.length > 0 && (
                <div>
                  <h2 className="p-subhead">{t.recipe.inPlans}</h2>
                  <ul className="pp-planlinks">
                    {planLinks.map((k) => (
                      <li key={k}>
                        <Link href={url.plan(loc, planSlug(loc, k))}>{planText(loc, k).h1} <IconArrow size={15} /></Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="p-section pl-band">
        <div className="p-wrap">
          <h2 className="p-h2 pl-bandtitle">{t.recipe.related}</h2>
          <RecipeGrid loc={loc} recipes={more} priorityCount={0} wide />
        </div>
      </section>
    </Shell>
  )
}

// ── meal ideas ──────────────────────────────────────────────────────────────

export function IdeasIndexPage({ loc, same }: { loc: Loc; same: Same }) {
  const t = T(loc)
  const all = hubs(loc)
  return (
    <Shell loc={loc} ct="ideas" same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[{ name: t.crumbs.home, path: url.home(loc) }, { name: t.nav.ideas, path: "" }]}
        eyebrow={ed(loc).label}
        title={t.ideas.indexH1}
        lead={t.ideas.indexLead}
        variant="photos"
        aside={<HeadPhotos ids={publicRecipes(loc).slice(3, 6).map((r) => r.id)} />}
      />
      <JsonLd data={itemListLd(t.ideas.indexH1, all.map((h) => url.idea(loc, h.slug)))} />
      <section className="p-section">
        <div className="p-wrap">
          <HubGroups loc={loc} hubs={all} />
        </div>
      </section>
      <CtaBanner loc={loc} ct="ideas" dishes={publicRecipes(loc).slice(0, 3).map((r) => r.id)} />
    </Shell>
  )
}

export function HubPage({ loc, hub, same }: { loc: Loc; hub: Hub; same: Same }) {
  const t = T(loc)
  const lang = ed(loc).lang
  const all = [...hub.list].sort((a, b) => a.name.localeCompare(b.name, lang))
  // The dishes with a page first, then a few more as a preview; the rest is in the app.
  const list = [...all.filter((r) => isPublic(loc, r.id)), ...all.filter((r) => !isPublic(loc, r.id))].slice(0, 12)
  const avgPrice = all.reduce((s, r) => s + r.price, 0) / all.length
  const avgMin = Math.round(all.reduce((s, r) => s + clock(r), 0) / all.length)
  const siblings = hubs(loc).filter((h) => h.group === hub.group && h.key !== hub.key)
  const others = hubs(loc).filter((h) => h.group !== hub.group).slice(0, 12)
  return (
    <Shell loc={loc} ct="hub" same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[
          { name: t.crumbs.home, path: url.home(loc) },
          { name: t.nav.ideas, path: url.section(loc, "ideas") },
          { name: hub.title, path: "" },
        ]}
        eyebrow={t.ideas.groups[hub.group]}
        title={hub.title}
        lead={hub.lead}
        variant="photos"
        aside={<HeadPhotos ids={list.slice(0, 3).map((r) => r.id)} />}
      >
        <ul className="p-facts pp-facts--row hub-facts">
          <li><strong>{all.length}</strong><span>{t.ideas.count}</span></li>
          <li><strong>{ed(loc).money(Math.round(avgPrice * 100) / 100)}</strong><span>{t.ideas.avgCost}</span></li>
          <li><strong>{avgMin} {t.recipe.min}</strong><span>{t.ideas.avgTime}</span></li>
        </ul>
      </PageHead>
      <JsonLd data={itemListLd(hub.title, list.filter((r) => isPublic(loc, r.id)).map((r) => url.recipe(loc, r.id)))} />
      <section className="p-section">
        <div className="p-wrap">
          <h2 className="p-vh">{t.nav.recipes}</h2>
          {hub.group === "freefrom" && <p className="p-fineprint">{t.ideas.freeFromNote}</p>}
          <RecipeGrid loc={loc} recipes={list} priorityCount={6} />
          <MoreInApp loc={loc} ct="hub-more" n={all.length - list.length} />
        </div>
      </section>
      <section className="p-section pl-band">
        <div className="p-wrap">
          {siblings.length > 0 && (
            <>
              <h2 className="p-subhead">{t.ideas.groups[hub.group]}</h2>
              <HubLinks loc={loc} hubs={siblings} />
            </>
          )}
          <h2 className="p-subhead">{t.recipe.browse}</h2>
          <HubLinks loc={loc} hubs={others} />
        </div>
      </section>
      <CtaBanner loc={loc} ct="hub" dishes={list.slice(0, 3).map((r) => r.id)} />
    </Shell>
  )
}

// ── weekly plans ────────────────────────────────────────────────────────────

function weekVars() {
  const w = isoWeek()
  return { week: w.week, year: w.year }
}

type ExtraLink = { href: string; label: string }

function PlanLinks({ loc, keys, current, extra = [] }: { loc: Loc; keys: PlanKey[]; current?: string; extra?: ExtraLink[] }) {
  return (
    <ul className="pp-planlinks">
      {keys.filter((k) => k !== current).map((k) => (
        <li key={k}>
          <Link href={url.plan(loc, planSlug(loc, k))}>{planText(loc, k).h1} <IconArrow size={15} /></Link>
        </li>
      ))}
      {extra.map((l) => (
        <li key={l.href}>
          <Link href={l.href}>{l.label} <IconArrow size={15} /></Link>
        </li>
      ))}
    </ul>
  )
}

/** Links to the budget ladder of an edition that has one: the page that lists them all, then each menu. */
export function budgetLinks(loc: Loc, current?: string): ExtraLink[] {
  const c = pagesOf(loc)
  if (!c || !hasBudgetHub(loc)) return []
  return [
    ...(current === c.budget.hubSlug ? [] : [{ href: budgetHubUrl(loc), label: c.budget.hub.h1 }]),
    ...budgetPlans(loc).filter((b) => b.slug !== current).map((b) => ({ href: url.plan(loc, b.slug), label: budgetPlanText(loc, b).h1 })),
  ]
}

/** The fact pages of an edition that has them, as links under a plan. */
export function FactLinks({ loc }: { loc: Loc }) {
  const c = pagesOf(loc)
  if (!c) return null
  return (
    <>
      <h2 className="p-subhead">{c.plan.factLinks}</h2>
      <ul className="pp-planlinks">
        {FACT_DOCS.map((d) => (
          <li key={d}>
            <Link href={factUrl(loc, d)}>{c.facts.nav[d]} <IconArrow size={15} /></Link>
          </li>
        ))}
      </ul>
    </>
  )
}

export function PlansIndexPage({ loc, same }: { loc: Loc; same: Same }) {
  const t = T(loc)
  const keys = planKeys(loc)
  const goal: PlanKey[] = ["week", "budget", "budget-mid", "family", "for-one", "full-week"]
  const week = planFor(loc, "week")
  return (
    <Shell loc={loc} ct="plans" same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[{ name: t.crumbs.home, path: url.home(loc) }, { name: t.nav.plans, path: "" }]}
        eyebrow={planExtra(loc, week, {})?.eyebrow ?? fill(t.plans.week, weekVars())}
        title={t.plans.indexH1}
        lead={t.plans.indexLead}
        variant="plan"
        aside={<PlanStage loc={loc} plan={week} />}
      >
        <CtaBlock loc={loc} ct="plans-hero" />
      </PageHead>
      <JsonLd
        data={itemListLd(t.plans.indexH1, [
          ...keys.map((k) => url.plan(loc, planSlug(loc, k))),
          ...budgetLinks(loc).map((l) => l.href),
          ...stores(loc).map((s) => url.plan(loc, s.slug)),
        ])}
      />
      <section className="p-section pl-main">
        <div className="p-wrap">
          <WeekTotals loc={loc} plan={week} ticketLabel={pagesOf(loc)?.plan.ticketHead} />
          <div className="pl-headrow">
            <h2 className="p-h2">{planText(loc, "week").h1}</h2>
            <Link href={url.plan(loc, planSlug(loc, "week"))} className="p-btn p-btn--ghost">
              {t.home.weekCta} <IconArrow size={18} />
            </Link>
          </div>
          <WeekBoard loc={loc} plan={week} eager={5} />
        </div>
      </section>
      <section className="p-section pl-band">
        <div className="p-wrap">
          <h2 className="p-subhead">{t.plans.byGoal}</h2>
          <PlanLinks loc={loc} keys={keys.filter((k) => goal.includes(k))} extra={budgetLinks(loc)} />
          <h2 className="p-subhead">{t.plans.byDiet}</h2>
          <PlanLinks loc={loc} keys={keys.filter((k) => !goal.includes(k))} />
          <h2 className="p-subhead">{t.plans.byStore}</h2>
          <StoreWall loc={loc} stores={stores(loc)} />
        </div>
      </section>
      <CtaBanner loc={loc} ct="plans" dishes={week.meals.slice(0, 3).map((m) => m.recipe.id)} />
    </Shell>
  )
}

export function PlanPage({
  loc,
  same,
  planKey,
  store,
  budget,
}: {
  loc: Loc
  same: Same
  planKey?: PlanKey
  store?: Store
  /** A menu of the edition's budget ladder. */
  budget?: BudgetPlan
}) {
  const t = T(loc)
  const text = store ? storePlanText(loc, store) : budget ? budgetPlanText(loc, budget) : planText(loc, planKey!)
  const plan: Plan = store ? storePlan(loc, store.slug) : budget ? budgetPlanFor(loc, budget) : planFor(loc, planKey!)
  // With the copy of the edition's language: the dated week, the ticket in whole packs and the texts built from this page's own menu.
  const es = planExtra(loc, plan, { store, budget, main: planKey === "week" })
  const P = es ? pagesOf(loc)!.plan : undefined
  const v = { ...vars(loc), store: store?.name ?? "", people: peopleLabel(loc, plan.people) }
  const dishes = plan.meals.map((m) => m.recipe)
  const ct = store ? "store" : "plan"
  const keys = planKeys(loc)

  // The same week costed for other household sizes (per-serving costs scale linearly).
  const scale = [1, 2, 4].map((n) => ({ n, total: Math.round(plan.perServing * dishes.length * n * 100) / 100 }))
  const faq = [
    { q: t.plans.faqHow, a: fill(t.plans.faqHowA, v) },
    { q: t.plans.faqCost, a: fill(t.plans.faqCostA, v) },
    { q: t.plans.faqChange, a: t.plans.faqChangeA },
    ...(es?.faq ?? []),
  ]

  return (
    <Shell loc={loc} ct={ct} same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[
          { name: t.crumbs.home, path: url.home(loc) },
          { name: t.nav.plans, path: url.section(loc, "plans") },
          { name: text.h1, path: "" },
        ]}
        eyebrow={es?.eyebrow ?? fill(t.plans.updated, weekVars())}
        title={text.h1}
        lead={es?.lead ?? text.lead}
        variant="plan"
        aside={<PlanStage loc={loc} plan={plan} store={store} />}
      >
        <CtaBlock loc={loc} ct={`${ct}-hero`} />
      </PageHead>
      <JsonLd data={[itemListLd(text.h1, dishes.filter((r) => isPublic(loc, r.id)).map((r) => url.recipe(loc, r.id))), faqLd(faq)]} />

      <section className="p-section pl-main">
        <div className="p-wrap">
          <WeekTotals loc={loc} plan={plan} ticketLabel={P?.ticketHead} />
          {P && plan.ticket && (
            <p className="pp-samplenote pl-ticketnote">
              <span>
                {P.servingsLabel} <strong>{ed(loc).money(plan.total)}</strong>.{" "}
                {fill(P.ticketRest, { staples: ed(loc).money(plan.ticket.staples) })}{" "}
                <Link href={factUrl(loc, "cost")}>{P.how}</Link>
              </span>
            </p>
          )}
          {es?.intro && <p className="p-lead pl-intro">{es.intro}</p>}
          <WeekBoard loc={loc} plan={plan} eager={5} />
          <p className="p-fineprint pl-note">{fill(store ? t.plans.storeNote : t.plans.costNote, v)}</p>
          <AppCallout loc={loc} ct={ct} title={t.cta.openPlan} body={fill(t.cta.openPlanBody, v)} />
        </div>
      </section>

      <section className="p-section pl-band" id="list">
        <div className="p-wrap">
          <div className="pl-listgrid">
            <div>
              <h2 className="p-h2">{t.plans.list}</h2>
              <p className="p-lead pl-listlead">{fill(t.plans.listLead, { ...v, n: dishes.length })}</p>
              <ShoppingList loc={loc} plan={plan} />
            </div>
            <aside className="pl-side">
              <Ticket loc={loc} plan={plan} limit={14} />
            </aside>
          </div>

          <h2 className="p-subhead pl-gap">{P ? P.scaleTitle : t.plans.scale}</h2>
          <ul className="p-facts pp-facts--row pl-scale">
            {es && P
              ? es.scale.map((s) => (
                  <li key={s.n} className={s.n === plan.people ? "is-current" : undefined}>
                    <strong>{ed(loc).money(s.ticket)}</strong>
                    <span>{peopleLabel(loc, s.n)} · {P.scaleTicket}</span>
                    <span>{fill(P.scaleServings, { price: ed(loc).money(s.servings) })}</span>
                  </li>
                ))
              : scale.map((s) => (
                  <li key={s.n} className={s.n === plan.people ? "is-current" : undefined}>
                    <strong>{ed(loc).money(s.total)}</strong><span>{peopleLabel(loc, s.n)}</span>
                  </li>
                ))}
          </ul>
          {P && <p className="p-fineprint">{P.scaleNote} <Link href={factUrl(loc, "cost")}>{P.how}</Link>.</p>}
          {store && <p className="p-fineprint">{fill(t.plans.costNote, v)}</p>}
        </div>
      </section>

      <section className="p-section pl-more">
        <div className="p-wrap">
          <div className="p-faq">
            {faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>

          <h2 className="p-subhead pl-gap">{t.plans.more}</h2>
          <PlanLinks loc={loc} keys={keys} current={planKey} extra={budgetLinks(loc, budget?.slug)} />
          <h2 className="p-subhead">{t.plans.byStore}</h2>
          <StoreWall loc={loc} stores={stores(loc)} current={store?.slug} />
          <FactLinks loc={loc} />
        </div>
      </section>
      <CtaBanner loc={loc} ct={ct} dishes={dishes.slice(0, 3).map((r) => r.id)} />
    </Shell>
  )
}

export { buildPlan, moneyShort }
