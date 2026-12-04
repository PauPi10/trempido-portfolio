// The extra pages of an edition whose language has a content module
// (lib/pick/i18n/pages): the index of budget plans and the three fact pages
// (pricing, how costs are estimated, what Pick is). The copy comes from the
// module; every number comes from the same data the rest of the site uses.

import Link from "next/link"
import { priceTableFacts } from "@/lib/pick/basket"
import { SAMPLE_SIZE, recipes, stats, stores } from "@/lib/pick/catalog"
import { fill } from "@/lib/pick/i18n"
import { FACT_DOCS, budgetHubUrl, factUrl, pagesOf, type Block, type FactDoc, type Faq } from "@/lib/pick/i18n/pages"
import { BUDGETS, PLAN_DEFS, budgetPlanFor, planFor, ticketFor, type Plan } from "@/lib/pick/plans"
import { budgetPlanText, budgetPlans, hasBudgetHub, planKeys, planSlug, planText } from "@/lib/pick/route"
import { SITE, abs, ed, moneyShort, url, type Loc } from "@/lib/pick/site"
import { AppCallout, CtaBanner, CtaBlock, PageHead, Shell, StoreWall, T } from "./chrome"
import { PlanStage, Ticket } from "./device"
import { homeLd } from "./home"
import { IconArrow } from "./icons"
import { faqLd, itemListLd, JsonLd, LD_ID } from "./jsonld"
import { FactLinks, featuredHubs } from "./pages"
import { peopleLabel } from "./week"

type Same = Partial<Record<Loc, string>>

/** The content module of an edition that has these pages (the resolver only routes here when it exists). */
const C = (loc: Loc) => pagesOf(loc)!
const amount = (s: string) => Number(s.replace(/[^\d.,]/g, "").replace(",", "."))

function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="p-faq">
      {items.map((f) => (
        <details key={f.q}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  )
}

function Blocks({ blocks, vars }: { blocks: Block[]; vars: Record<string, string | number> }) {
  return (
    <>
      {blocks.map((b) => (
        <section key={b.h2}>
          <h2>{b.h2}</h2>
          {b.ol && <ol>{b.ol.map((x) => <li key={x}>{fill(x, vars)}</li>)}</ol>}
          {b.p?.map((x) => <p key={x}>{fill(x, vars)}</p>)}
          {b.ul && <ul>{b.ul.map((x) => <li key={x}>{fill(x, vars)}</li>)}</ul>}
        </section>
      ))}
    </>
  )
}

/** The other fact pages and the weekly menus, at the foot of a fact page. */
function FactFoot({ loc, doc }: { loc: Loc; doc: FactDoc }) {
  return (
    <ul className="pp-planlinks">
      {FACT_DOCS.filter((d) => d !== doc).map((d) => (
        <li key={d}><Link href={factUrl(loc, d)}>{C(loc).facts.nav[d]} <IconArrow size={15} /></Link></li>
      ))}
      <li><Link href={url.plan(loc, planSlug(loc, "week"))}>{planText(loc, "week").h1} <IconArrow size={15} /></Link></li>
      {hasBudgetHub(loc) && <li><Link href={budgetHubUrl(loc)}>{C(loc).budget.hub.h1} <IconArrow size={15} /></Link></li>}
    </ul>
  )
}

function pageLd(loc: Loc, doc: FactDoc, type: "WebPage" | "Article", name: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": type,
    ...(type === "Article" ? { headline: name, author: { "@id": LD_ID.org }, datePublished: "2026-12-02", image: abs("/images/pick/og.jpg") } : { name }),
    description,
    url: abs(factUrl(loc, doc)),
    mainEntityOfPage: abs(factUrl(loc, doc)),
    inLanguage: ed(loc).hreflang,
    dateModified: SITE.updated,
    isPartOf: { "@id": LD_ID.site },
    publisher: { "@id": LD_ID.org },
    about: { "@id": LD_ID.app },
  }
}

// ── the numbers the fact pages quote ────────────────────────────────────────

function tableFacts(loc: Loc) {
  const c = C(loc).facts.cost
  return priceTableFacts(loc, recipes(loc), { sample: c.tableSample?.[loc], stapleNames: c.stapleSample?.[loc] })
}

export function factVars(loc: Loc) {
  const c = C(loc)
  const e = ed(loc)
  const s = stats(loc)
  const yearly = amount(e.yearly), weekly = amount(e.weekly)
  const table = tableFacts(loc)
  const chains = stores(loc)
  return {
    country: e.country,
    stores: chains.length,
    store1: chains[0]?.name ?? "", store2: chains[1]?.name ?? "", store3: chains[2]?.name ?? "",
    lo: moneyShort(loc, BUDGETS[loc].mid),
    hi: moneyShort(loc, BUDGETS[loc].mid * 2),
    yearly: e.yearly,
    weekly: e.weekly,
    perWeek: e.money(Math.round((yearly / 52) * 100) / 100),
    perMonth: e.money(Math.round((yearly / 12) * 100) / 100),
    perYear: e.money(Math.round(weekly * 52 * 100) / 100),
    n: s.count,
    min: e.money(s.minPrice),
    max: e.money(s.maxPrice),
    avg: e.money(s.avgPrice),
    date: c.format.date(SITE.updated),
    email: SITE.supportEmail,
    products: table?.products ?? 0,
    staples: table?.staples ?? 0,
    revised: table?.revised ? c.format.month(table.revised) : "",
    sample: SAMPLE_SIZE,
    plans: planKeys(loc).length + budgetPlans(loc).length + stores(loc).length,
    range: c.format.weekRange(),
  }
}

/** This week's main menu costed for 1, 2 and 4 people: the worked example of the method page. */
function example(loc: Loc) {
  const plan = planFor(loc, "week")
  const dishes = plan.meals.map((m) => m.recipe)
  const rows = [1, 2, 4].map((n) => {
    const t = ticketFor(loc, plan, n)!
    return { n, servings: Math.round(plan.perServing * dishes.length * n * 100) / 100, ...t }
  })
  return { plan, rows, count: dishes.length, dishes: C(loc).format.list(dishes.map((r) => C(loc).format.dish(r.name))) }
}

export function factFaq(loc: Loc, doc: FactDoc): Faq[] {
  const v: Record<string, string | number> = factVars(loc)
  if (doc === "cost") {
    const ex = example(loc)
    const money = ed(loc).money
    Object.assign(v, { t1: money(ex.rows[0].total), t2: money(ex.rows[1].total), s1: money(ex.rows[0].servings), s2: money(ex.rows[1].servings) })
  }
  const src = C(loc).facts[doc].faq
  return src.map((f) => ({ q: fill(f.q, v), a: fill(f.a, v) }))
}

// ── pricing (/es/precios, /pricing) ─────────────────────────────────────────────────────────────

function PricingPage({ loc, same }: { loc: Loc; same: Same }) {
  const f = C(loc).facts
  const c = f.pricing
  const ct = f.ct.pricing
  const v = factVars(loc)
  const faq = factFaq(loc, "pricing")
  const week = planFor(loc, "week")
  // The same app node as the home (same @id), with its two offers; no ratings.
  const app = homeLd(loc)[0]
  return (
    <Shell loc={loc} ct={ct} same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[{ name: T(loc).crumbs.home, path: url.home(loc) }, { name: f.nav.pricing, path: "" }]}
        eyebrow={fill(c.eyebrow, v)}
        title={c.h1}
        lead={fill(c.lead, v)}
        variant="stage"
        aside={<PlanStage loc={loc} plan={week} />}
      >
        <CtaBlock loc={loc} ct={`${ct}-hero`} />
      </PageHead>
      <JsonLd data={[pageLd(loc, "pricing", "WebPage", fill(c.title, v), fill(c.description, v)), app, faqLd(faq)]} />
      <section className="p-section">
        <div className="p-wrap p-prose pp-prose-wide pe-prose">
          <p className="p-prose__meta">{fill(c.updated, v)}</p>
          <h2>{c.plansTitle}</h2>
          <div className="pp-tablewrap">
            <table className="pp-table pp-table--plain">
              <thead>
                <tr><th>{c.cols.plan}</th><th>{c.cols.price}</th><th>{c.cols.trial}</th><th>{c.cols.equals}</th></tr>
              </thead>
              <tbody>
                <tr><th scope="row">{c.yearly.name}</th><td>{fill(c.yearly.price, v)}</td><td>{c.yearly.trial}</td><td>{fill(c.yearly.equals, v)}</td></tr>
                <tr><th scope="row">{c.weekly.name}</th><td>{fill(c.weekly.price, v)}</td><td>{c.weekly.trial}</td><td>{fill(c.weekly.equals, v)}</td></tr>
              </tbody>
            </table>
          </div>
          <p>{c.plansNote}</p>
          <Blocks blocks={c.blocks} vars={v} />
          <AppCallout loc={loc} ct={ct} title={T(loc).cta.bannerTitle} body={T(loc).cta.bannerBody} />
          <h2>{c.faqTitle}</h2>
          <FaqList items={faq} />
          <h2>{f.moreTitle}</h2>
          <FactFoot loc={loc} doc="pricing" />
        </div>
      </section>
      <CtaBanner loc={loc} ct={ct} dishes={week.meals.slice(0, 3).map((m) => m.recipe.id)} />
    </Shell>
  )
}

// ── method (/es/como-calculamos-el-coste, /how-we-estimate-cost) ────────────────────────────────────────────

function CostPage({ loc, same }: { loc: Loc; same: Same }) {
  const f = C(loc).facts
  const c = f.cost
  const ct = f.ct.cost
  const v = factVars(loc)
  const money = ed(loc).money
  const table = tableFacts(loc)!
  const ex = example(loc)
  const faq = factFaq(loc, "cost")
  const packLabel = C(loc).format.pack
  return (
    <Shell loc={loc} ct={ct} same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[{ name: T(loc).crumbs.home, path: url.home(loc) }, { name: f.nav.cost, path: "" }]}
        eyebrow={c.eyebrow}
        title={c.h1}
        lead={fill(c.lead, v)}
        variant="stage"
        aside={<Ticket loc={loc} plan={ex.plan} className="pe-ticket" limit={7} />}
      />
      <JsonLd data={[pageLd(loc, "cost", "Article", fill(c.title, v), fill(c.description, v)), faqLd(faq)]} />
      <section className="p-section">
        <div className="p-wrap p-prose pp-prose-wide pe-prose">
          <p className="p-prose__meta">{fill(c.updated, v)}</p>

          <h2>{c.shortTitle}</h2>
          <ul>{c.short.map((x) => <li key={x}>{fill(x, v)}</li>)}</ul>

          <h2>{c.twoTitle}</h2>
          {c.two.map((x) => <p key={x}>{fill(x, v)}</p>)}

          <h2>{c.exampleTitle}</h2>
          <p>{fill(c.example, { ...v, dishes: ex.dishes, count: ex.count })}</p>
          <div className="pp-tablewrap">
            <table className="pp-table pp-table--plain">
              <thead>
                <tr>
                  <th>{c.exampleCols.people}</th><th>{c.exampleCols.servings}</th><th>{c.exampleCols.ticket}</th>
                  <th>{c.exampleCols.staples}</th><th>{c.exampleCols.leftover}</th>
                </tr>
              </thead>
              <tbody>
                {ex.rows.map((r) => (
                  <tr key={r.n}>
                    <th scope="row">{peopleLabel(loc, r.n)}</th>
                    <td>{money(r.servings)}</td><td>{money(r.total)}</td><td>{money(r.staples)}</td><td>{money(r.leftover)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="p-fineprint">
            {c.exampleNote} <Link href={url.plan(loc, planSlug(loc, "week"))}>{planText(loc, "week").h1}</Link>.
          </p>

          <h2>{c.stepsTitle}</h2>
          <ol>{c.steps.map((x) => <li key={x}>{fill(x, v)}</li>)}</ol>

          <h2>{c.tableTitle}</h2>
          <p>{fill(c.table, v)}</p>
          <div className="pp-tablewrap">
            <table className="pp-table pp-table--plain">
              <thead>
                <tr><th>{c.tableCols.product}</th><th>{c.tableCols.pack}</th><th>{c.tableCols.price}</th></tr>
              </thead>
              <tbody>
                {table.sample.map((p) => (
                  <tr key={p.name}><th scope="row">{p.name}</th><td>{packLabel(p.pack, p.unit)}</td><td>{money(p.price)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>{c.staplesTitle}</h2>
          <p>{fill(c.staplesBody, { ...v, names: C(loc).format.list(table.stapleNames.map((n) => (ed(loc).lang === "de" ? n : n.toLowerCase()))) })}</p>

          <h2>{c.notTitle}</h2>
          <ul>{c.not.map((x) => <li key={x}>{fill(x, v)}</li>)}</ul>

          <h2>{c.errorTitle}</h2>
          {c.error.map((x) => <p key={x}>{fill(x, v)}</p>)}

          <h2>{c.webTitle}</h2>
          <ul>{c.web.map((x) => <li key={x}>{fill(x, v)}</li>)}</ul>

          <AppCallout loc={loc} ct={ct} title={T(loc).cta.bannerTitle} body={T(loc).cta.bannerBody} />

          <h2>{c.faqTitle}</h2>
          <FaqList items={faq} />
          <h2>{f.moreTitle}</h2>
          <FactFoot loc={loc} doc="cost" />
        </div>
      </section>
      <CtaBanner loc={loc} ct={ct} dishes={ex.plan.meals.slice(0, 3).map((m) => m.recipe.id)} />
    </Shell>
  )
}

// ── fact sheet (/es/que-es-pick, /what-is-pick) ─────────────────────────────────────────────────────────

function AboutPage({ loc, same }: { loc: Loc; same: Same }) {
  const f = C(loc).facts
  const c = f.about
  const ct = f.ct.about
  const v = factVars(loc)
  const faq = factFaq(loc, "about")
  const week = planFor(loc, "week")
  return (
    <Shell loc={loc} ct={ct} same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[{ name: T(loc).crumbs.home, path: url.home(loc) }, { name: f.nav.about, path: "" }]}
        eyebrow={c.eyebrow}
        title={c.h1}
        lead={fill(c.lead, v)}
        variant="stage"
        aside={<PlanStage loc={loc} plan={week} />}
      >
        <CtaBlock loc={loc} ct={`${ct}-hero`} />
      </PageHead>
      <JsonLd data={[pageLd(loc, "about", "WebPage", fill(c.title, v), fill(c.description, v)), faqLd(faq)]} />
      <section className="p-section">
        <div className="p-wrap p-prose pp-prose-wide pe-prose">
          <p className="p-prose__meta">{fill(c.updated, v)}</p>
          <h2>{c.factsTitle}</h2>
          <div className="pp-tablewrap">
            <table className="pp-table pp-table--plain pp-table--facts">
              <tbody>
                {c.facts.map(([k, x]) => (
                  <tr key={k}><th scope="row">{fill(k, v)}</th><td>{fill(x, v)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <Blocks blocks={c.blocks} vars={v} />

          <h2>{c.compareTitle}</h2>
          <div className="pp-tablewrap">
            <table className="pp-table">
              <thead>
                <tr><th><span className="p-vh">{c.compareCols.what}</span></th><th>{c.compareCols.app}</th><th>{c.compareCols.web}</th></tr>
              </thead>
              <tbody>
                {c.compare.map(([k, web, app]) => (
                  <tr key={k}><th scope="row">{k}</th><td>{fill(app, v)}</td><td>{fill(web, v)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>{c.forTitle}</h2>
          <ul>{c.forYes.map((x) => <li key={x}>{fill(x, v)}</li>)}</ul>
          <h2>{c.forNoTitle}</h2>
          <ul>{c.forNo.map((x) => <li key={x}>{fill(x, v)}</li>)}</ul>

          <AppCallout loc={loc} ct={ct} title={T(loc).cta.bannerTitle} body={T(loc).cta.bannerBody} />

          <h2>{c.faqTitle}</h2>
          <FaqList items={faq} />
          <h2>{f.moreTitle}</h2>
          <FactFoot loc={loc} doc="about" />
        </div>
      </section>
      <CtaBanner loc={loc} ct={ct} dishes={week.meals.slice(0, 3).map((m) => m.recipe.id)} />
    </Shell>
  )
}

export function FactPage({ loc, doc, same }: { loc: Loc; doc: FactDoc; same: Same }) {
  if (doc === "pricing") return <PricingPage loc={loc} same={same} />
  if (doc === "cost") return <CostPage loc={loc} same={same} />
  return <AboutPage loc={loc} same={same} />
}

export function factTexts(loc: Loc, doc: FactDoc) {
  const v = factVars(loc)
  const c = C(loc).facts[doc]
  return { title: fill(c.title, v), description: fill(c.description, v) }
}

// ── index of budget plans (/es/menu-semanal/economico, /meal-plans/budget) ──────────────────────────────────────────────

type Row = { href: string; name: string; what: string; plan: Plan }

/** Every menu with a cap, cheapest cap first: the two that every edition has and the edition's ladder. */
export function budgetRows(loc: Loc): Row[] {
  const c = C(loc)
  const fixed: Row[] = (["budget", "budget-mid"] as const)
    .filter((k) => planKeys(loc).includes(k))
    .map((k) => {
      const def = PLAN_DEFS.find((d) => d.key === k)!
      return {
        href: url.plan(loc, planSlug(loc, k)), name: planText(loc, k).h1,
        what: fill(c.budget.shortFixed, { nights: def.nights, people: def.people }), plan: planFor(loc, k),
      }
    })
  const ladder: Row[] = budgetPlans(loc).map((b) => {
    const text = budgetPlanText(loc, b)
    return { href: url.plan(loc, b.slug), name: text.h1, what: text.short, plan: budgetPlanFor(loc, b) }
  })
  return [...fixed, ...ladder].sort((a, b) => a.plan.people - b.plan.people || a.plan.budget! - b.plan.budget!)
}

function hubVars(loc: Loc) {
  const rows = budgetRows(loc)
  const caps = rows.map((r) => r.plan.budget!)
  const money = ed(loc).money
  const cheap = rows.reduce((m, r) => (r.plan.ticket!.total < m.plan.ticket!.total ? r : m), rows[0])
  const per = rows.reduce((m, r) => (r.plan.perServing < m.plan.perServing ? r : m), rows[0])
  return {
    rows,
    v: {
      n: rows.length,
      min: moneyShort(loc, Math.min(...caps)),
      max: moneyShort(loc, Math.max(...caps)),
      range: C(loc).format.weekRange(),
      country: ed(loc).country,
      households: C(loc).format.list([...new Set(rows.map((r) => r.plan.people))].sort((a, b) => a - b).map(String), true),
      cheapName: cheap.name, cheapTicket: money(cheap.plan.ticket!.total),
      perName: per.name, perPrice: money(per.plan.perServing),
      yearly: ed(loc).yearly, weekly: ed(loc).weekly,
    },
  }
}

export function budgetHubTexts(loc: Loc) {
  const { v } = hubVars(loc)
  const c = C(loc).budget.hub
  return { title: fill(c.title, v), description: fill(c.description, v) }
}

export function BudgetHubPage({ loc, same }: { loc: Loc; same: Same }) {
  const t = T(loc)
  const content = C(loc)
  const c = content.budget.hub
  const { rows, v } = hubVars(loc)
  const money = ed(loc).money
  const faq = c.faq.map((f) => ({ q: fill(f.q, v), a: fill(f.a, v) }))
  const lead = rows[0].plan
  return (
    <Shell loc={loc} ct="budget-hub" same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[
          { name: t.crumbs.home, path: url.home(loc) },
          { name: t.nav.plans, path: url.section(loc, "plans") },
          { name: c.h1, path: "" },
        ]}
        eyebrow={fill(content.plan.weekOf, v)}
        title={c.h1}
        lead={fill(c.lead, v)}
        variant="plan"
        aside={<PlanStage loc={loc} plan={lead} />}
      >
        <CtaBlock loc={loc} ct="budget-hub-hero" />
      </PageHead>
      <JsonLd data={[itemListLd(c.h1, rows.map((r) => r.href)), faqLd(faq)]} />

      <section className="p-section pe-hub">
        <div className="p-wrap">
          <h2 className="p-h2">{c.tableTitle}</h2>
          <div className="pp-tablewrap">
            <table className="pp-table pp-table--plain pe-ladder">
              <thead>
                <tr>
                  <th>{c.cols.menu}</th><th>{c.cols.what}</th><th>{c.cols.cap}</th>
                  <th>{c.cols.servings}</th><th>{c.cols.ticket}</th><th>{c.cols.per}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.href}>
                    <th scope="row"><Link href={r.href}>{r.name}</Link></th>
                    <td>{r.what}</td>
                    <td>{moneyShort(loc, r.plan.budget!)}</td>
                    <td>{money(r.plan.total)}</td>
                    <td><strong>{money(r.plan.ticket!.total)}</strong></td>
                    <td>{money(r.plan.perServing)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="p-fineprint">
            {fill(c.tableNote, v)} <Link href={factUrl(loc, "cost")}>{content.facts.nav.cost}</Link>.
          </p>

          <div className="p-prose pp-prose-wide pe-prose pe-hubprose">
            <h2>{c.readTitle}</h2>
            {c.read.map((x) => <p key={x}>{fill(x, v)}</p>)}
            <h2>{c.pickTitle}</h2>
            <ul>{c.pick.map((x) => <li key={x}>{fill(x, v)}</li>)}</ul>
          </div>
          <AppCallout loc={loc} ct="budget-hub" title={t.cta.openPlan} body={fill(t.cta.openPlanBody, { n: stats(loc).count })} />
        </div>
      </section>

      <section className="p-section pl-more">
        <div className="p-wrap">
          <FaqList items={faq} />
          <h2 className="p-subhead pl-gap">{t.plans.more}</h2>
          <ul className="pp-planlinks">
            {planKeys(loc).filter((k) => k !== "budget" && k !== "budget-mid").map((k) => ({ href: url.plan(loc, planSlug(loc, k)), label: planText(loc, k).h1 })).map((l) => (
              <li key={l.href}><Link href={l.href}>{l.label} <IconArrow size={15} /></Link></li>
            ))}
          </ul>
          <h2 className="p-subhead">{t.plans.byStore}</h2>
          <StoreWall loc={loc} stores={stores(loc)} />
          <FactLinks loc={loc} />
        </div>
      </section>
      <CtaBanner loc={loc} ct="budget-hub" dishes={lead.meals.slice(0, 3).map((m) => m.recipe.id)} />
    </Shell>
  )
}
