// Pages that only the Spain edition has for now: the list of budget menus and
// the three fact pages (prices, how costs are estimated, what Pick is). Copy
// lives in lib/pick/i18n/pages-es.ts; the numbers come from the same data the
// rest of the site uses.

import Link from "next/link"
import { priceTableFacts } from "@/lib/pick/basket"
import { SAMPLE_SIZE, stats, stores } from "@/lib/pick/catalog"
import { fill } from "@/lib/pick/i18n"
import {
  BUDGET_ES, BUDGET_HUB_ES, BUDGET_HUB_SLUG, BUDGET_SHORT_FIXED, COSTE_ES, FACT_DOCS, FACT_NAV_ES, PRECIOS_ES, QUE_ES,
  factUrl, monthEs, weekRangeEs, type Block, type FactDoc, type Faq,
} from "@/lib/pick/i18n/pages-es"
import { budgetPlanFor, planFor, ticketFor, type Plan } from "@/lib/pick/plans"
import { budgetPlans, planKeys, planSlug, planText } from "@/lib/pick/route"
import { SITE, abs, ed, moneyShort, url, type Loc } from "@/lib/pick/site"
import { AppCallout, CtaBanner, CtaBlock, PageHead, Shell, StoreWall, T } from "./chrome"
import { PlanStage, Ticket } from "./device"
import { homeLd } from "./home"
import { IconArrow } from "./icons"
import { faqLd, itemListLd, JsonLd, LD_ID } from "./jsonld"
import { FactLinks, featuredHubs } from "./pages"
import { listEs } from "./plan-es"
import { peopleLabel } from "./week"

type Same = Partial<Record<Loc, string>>

const dateEs = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number)
  return `${d} de ${monthEs(`${y}-${m}`)}`
}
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
        <li key={d}><Link href={factUrl(d)}>{FACT_NAV_ES[d]} <IconArrow size={15} /></Link></li>
      ))}
      <li><Link href={url.plan(loc, planSlug(loc, "week"))}>{planText(loc, "week").h1} <IconArrow size={15} /></Link></li>
      <li><Link href={url.plan(loc, BUDGET_HUB_SLUG)}>{BUDGET_HUB_ES.h1} <IconArrow size={15} /></Link></li>
    </ul>
  )
}

function pageLd(loc: Loc, doc: FactDoc, type: "WebPage" | "Article", name: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": type,
    ...(type === "Article" ? { headline: name, author: { "@id": LD_ID.org }, datePublished: "2026-12-02", image: abs("/images/pick/og.jpg") } : { name }),
    description,
    url: abs(factUrl(doc)),
    mainEntityOfPage: abs(factUrl(doc)),
    inLanguage: ed(loc).hreflang,
    dateModified: SITE.updated,
    isPartOf: { "@id": LD_ID.site },
    publisher: { "@id": LD_ID.org },
    about: { "@id": LD_ID.app },
  }
}

// ── the numbers the fact pages quote ────────────────────────────────────────

export function factVars(loc: Loc) {
  const e = ed(loc)
  const s = stats(loc)
  const yearly = amount(e.yearly), weekly = amount(e.weekly)
  const table = priceTableFacts(loc)
  return {
    yearly: e.yearly,
    weekly: e.weekly,
    perWeek: e.money(Math.round((yearly / 52) * 100) / 100),
    perMonth: e.money(Math.round((yearly / 12) * 100) / 100),
    perYear: e.money(Math.round(weekly * 52 * 100) / 100),
    n: s.count,
    min: e.money(s.minPrice),
    max: e.money(s.maxPrice),
    avg: e.money(s.avgPrice),
    date: dateEs(SITE.updated),
    email: SITE.supportEmail,
    products: table?.products ?? 0,
    staples: table?.staples ?? 0,
    revised: table ? monthEs(table.revised) : "",
    sample: SAMPLE_SIZE,
    plans: planKeys(loc).length + budgetPlans(loc).length + stores(loc).length,
    range: weekRangeEs(),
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
  return { plan, rows, dishes: listEs(dishes.map((r) => r.name.charAt(0).toLowerCase() + r.name.slice(1))) }
}

export function factFaq(loc: Loc, doc: FactDoc): Faq[] {
  const v: Record<string, string | number> = factVars(loc)
  if (doc === "coste") {
    const ex = example(loc)
    const money = ed(loc).money
    Object.assign(v, { t1: money(ex.rows[0].total), t2: money(ex.rows[1].total), s1: money(ex.rows[0].servings), s2: money(ex.rows[1].servings) })
  }
  const src = doc === "precios" ? PRECIOS_ES.faq : doc === "coste" ? COSTE_ES.faq : QUE_ES.faq
  return src.map((f) => ({ q: fill(f.q, v), a: fill(f.a, v) }))
}

// ── /es/precios ─────────────────────────────────────────────────────────────

function PreciosPage({ loc, same }: { loc: Loc; same: Same }) {
  const c = PRECIOS_ES
  const v = factVars(loc)
  const faq = factFaq(loc, "precios")
  const week = planFor(loc, "week")
  // The same app node as the home (same @id), with its two offers; no ratings.
  const app = homeLd(loc)[0]
  return (
    <Shell loc={loc} ct="precios" same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[{ name: T(loc).crumbs.home, path: url.home(loc) }, { name: FACT_NAV_ES.precios, path: "" }]}
        eyebrow={c.eyebrow}
        title={c.h1}
        lead={fill(c.lead, v)}
        variant="stage"
        aside={<PlanStage loc={loc} plan={week} />}
      >
        <CtaBlock loc={loc} ct="precios-hero" />
      </PageHead>
      <JsonLd data={[pageLd(loc, "precios", "WebPage", fill(c.title, v), fill(c.description, v)), app, faqLd(faq)]} />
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
                <tr><th scope="row">{c.yearly.name}</th><td>{v.yearly} al año</td><td>{c.yearly.trial}</td><td>{fill(c.yearly.equals, v)}</td></tr>
                <tr><th scope="row">{c.weekly.name}</th><td>{v.weekly} a la semana</td><td>{c.weekly.trial}</td><td>{fill(c.weekly.equals, v)}</td></tr>
              </tbody>
            </table>
          </div>
          <p>{c.plansNote}</p>
          <Blocks blocks={c.blocks} vars={v} />
          <AppCallout loc={loc} ct="precios" title={T(loc).cta.openPlan} body={fill(T(loc).cta.openPlanBody, v)} />
          <h2>Preguntas sobre el precio</h2>
          <FaqList items={faq} />
          <h2>Sigue leyendo</h2>
          <FactFoot loc={loc} doc="precios" />
        </div>
      </section>
      <CtaBanner loc={loc} ct="precios" dishes={week.meals.slice(0, 3).map((m) => m.recipe.id)} />
    </Shell>
  )
}

// ── /es/como-calculamos-el-coste ────────────────────────────────────────────

function CostePage({ loc, same }: { loc: Loc; same: Same }) {
  const c = COSTE_ES
  const v = factVars(loc)
  const money = ed(loc).money
  const table = priceTableFacts(loc)!
  const ex = example(loc)
  const faq = factFaq(loc, "coste")
  const packLabel = (pack: number, unit: string) => (unit === "g" && pack >= 1000 ? `${pack / 1000} kg` : unit === "ud" ? `${pack} unidades` : `${pack} ${unit}`)
  return (
    <Shell loc={loc} ct="coste" same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[{ name: T(loc).crumbs.home, path: url.home(loc) }, { name: FACT_NAV_ES.coste, path: "" }]}
        eyebrow={c.eyebrow}
        title={c.h1}
        lead={c.lead}
        variant="stage"
        aside={<Ticket loc={loc} plan={ex.plan} className="pe-ticket" limit={7} />}
      />
      <JsonLd data={[pageLd(loc, "coste", "Article", c.title, fill(c.description, v)), faqLd(faq)]} />
      <section className="p-section">
        <div className="p-wrap p-prose pp-prose-wide pe-prose">
          <p className="p-prose__meta">{fill(c.updated, v)}</p>

          <h2>{c.shortTitle}</h2>
          <ul>{c.short.map((x) => <li key={x}>{fill(x, v)}</li>)}</ul>

          <h2>{c.twoTitle}</h2>
          {c.two.map((x) => <p key={x}>{fill(x, v)}</p>)}

          <h2>{c.exampleTitle}</h2>
          <p>{fill(c.example, { ...v, dishes: ex.dishes })}</p>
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
          <ol>{c.steps.map((x) => <li key={x}>{x}</li>)}</ol>

          <h2>{c.tableTitle}</h2>
          <p>{c.table}</p>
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
          <p>{fill(c.staples, { ...v, names: listEs(table.stapleNames.map((n) => n.toLowerCase())) })}</p>

          <h2>{c.notTitle}</h2>
          <ul>{c.not.map((x) => <li key={x}>{x}</li>)}</ul>

          <h2>{c.errorTitle}</h2>
          {c.error.map((x) => <p key={x}>{x}</p>)}

          <h2>{c.webTitle}</h2>
          <ul>{c.web.map((x) => <li key={x}>{x}</li>)}</ul>

          <AppCallout loc={loc} ct="coste" title={T(loc).cta.openPlan} body={fill(T(loc).cta.openPlanBody, v)} />

          <h2>Preguntas sobre los costes</h2>
          <FaqList items={faq} />
          <h2>Sigue leyendo</h2>
          <FactFoot loc={loc} doc="coste" />
        </div>
      </section>
      <CtaBanner loc={loc} ct="coste" dishes={ex.plan.meals.slice(0, 3).map((m) => m.recipe.id)} />
    </Shell>
  )
}

// ── /es/que-es-pick ─────────────────────────────────────────────────────────

function QueEsPage({ loc, same }: { loc: Loc; same: Same }) {
  const c = QUE_ES
  const v = factVars(loc)
  const faq = factFaq(loc, "que-es")
  const week = planFor(loc, "week")
  return (
    <Shell loc={loc} ct="que-es" same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[{ name: T(loc).crumbs.home, path: url.home(loc) }, { name: FACT_NAV_ES["que-es"], path: "" }]}
        eyebrow={c.eyebrow}
        title={c.h1}
        lead={c.lead}
        variant="stage"
        aside={<PlanStage loc={loc} plan={week} />}
      >
        <CtaBlock loc={loc} ct="que-es-hero" />
      </PageHead>
      <JsonLd data={[pageLd(loc, "que-es", "WebPage", c.title, c.description), faqLd(faq)]} />
      <section className="p-section">
        <div className="p-wrap p-prose pp-prose-wide pe-prose">
          <p className="p-prose__meta">{fill(c.updated, v)}</p>
          <h2>{c.factsTitle}</h2>
          <div className="pp-tablewrap">
            <table className="pp-table pp-table--plain pp-table--facts">
              <tbody>
                {c.facts.map(([k, x]) => (
                  <tr key={k}><th scope="row">{k}</th><td>{fill(x, v)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <Blocks blocks={c.blocks} vars={v} />

          <h2>{c.compareTitle}</h2>
          <div className="pp-tablewrap">
            <table className="pp-table">
              <thead>
                <tr><th><span className="p-vh">Qué</span></th><th>{c.compareCols.app}</th><th>{c.compareCols.web}</th></tr>
              </thead>
              <tbody>
                {c.compare.map(([k, web, app]) => (
                  <tr key={k}><th scope="row">{k}</th><td>{fill(app, v)}</td><td>{fill(web, v)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>{c.forTitle}</h2>
          <ul>{c.forYes.map((x) => <li key={x}>{x}</li>)}</ul>
          <h2>{c.forNoTitle}</h2>
          <ul>{c.forNo.map((x) => <li key={x}>{x}</li>)}</ul>

          <AppCallout loc={loc} ct="que-es" title={T(loc).cta.openPlan} body={fill(T(loc).cta.openPlanBody, v)} />

          <h2>Preguntas frecuentes</h2>
          <FaqList items={faq} />
          <h2>Sigue leyendo</h2>
          <FactFoot loc={loc} doc="que-es" />
        </div>
      </section>
      <CtaBanner loc={loc} ct="que-es" dishes={week.meals.slice(0, 3).map((m) => m.recipe.id)} />
    </Shell>
  )
}

export function FactPage({ loc, doc, same }: { loc: Loc; doc: FactDoc; same: Same }) {
  if (doc === "precios") return <PreciosPage loc={loc} same={same} />
  if (doc === "coste") return <CostePage loc={loc} same={same} />
  return <QueEsPage loc={loc} same={same} />
}

export function factTexts(loc: Loc, doc: FactDoc) {
  const v = factVars(loc)
  const c = doc === "precios" ? PRECIOS_ES : doc === "coste" ? COSTE_ES : QUE_ES
  return { title: fill(c.title, v), description: fill(c.description, v) }
}

// ── /es/menu-semanal/economico ──────────────────────────────────────────────

type Row = { href: string; name: string; what: string; plan: Plan }

/** Every menu with a cap, cheapest cap first: the two that every edition has and the Spanish ladder. */
export function budgetRows(loc: Loc): Row[] {
  const fixed: Row[] = (["budget", "budget-mid"] as const)
    .filter((k) => planKeys(loc).includes(k))
    .map((k) => ({ href: url.plan(loc, planSlug(loc, k)), name: planText(loc, k).h1, what: BUDGET_SHORT_FIXED, plan: planFor(loc, k) }))
  const ladder: Row[] = budgetPlans(loc).map((b) => ({
    href: url.plan(loc, b.slug), name: BUDGET_ES[b.slug].h1, what: BUDGET_ES[b.slug].short, plan: budgetPlanFor(loc, b),
  }))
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
      range: weekRangeEs(),
      cheapName: cheap.name, cheapTicket: money(cheap.plan.ticket!.total),
      perName: per.name, perPrice: money(per.plan.perServing),
      yearly: ed(loc).yearly, weekly: ed(loc).weekly,
    },
  }
}

export function budgetHubTexts(loc: Loc) {
  const { v } = hubVars(loc)
  return { title: fill(BUDGET_HUB_ES.title, v), description: fill(BUDGET_HUB_ES.description, v) }
}

export function BudgetHubPage({ loc, same }: { loc: Loc; same: Same }) {
  const t = T(loc)
  const c = BUDGET_HUB_ES
  const { rows, v } = hubVars(loc)
  const money = ed(loc).money
  const faq = c.faq.map((f) => ({ q: f.q, a: fill(f.a, v) }))
  const lead = rows[0].plan
  return (
    <Shell loc={loc} ct="budget-hub" same={same} footerHubs={featuredHubs(loc)}>
      <PageHead
        crumbs={[
          { name: t.crumbs.home, path: url.home(loc) },
          { name: t.nav.plans, path: url.section(loc, "plans") },
          { name: c.h1, path: "" },
        ]}
        eyebrow={`Semana del ${v.range}`}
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
            {fill(c.tableNote, v)} <Link href={factUrl("coste")}>{FACT_NAV_ES.coste}</Link>.
          </p>

          <div className="p-prose pp-prose-wide pe-prose pe-hubprose">
            <h2>{c.readTitle}</h2>
            {c.read.map((x) => <p key={x}>{x}</p>)}
            <h2>{c.pickTitle}</h2>
            <ul>{c.pick.map((x) => <li key={x}>{x}</li>)}</ul>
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
