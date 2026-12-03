// Every page of every edition. lib/pick/route.ts decides what a path is.

import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { clock, stats } from "@/lib/pick/catalog"
import { dict, fill } from "@/lib/pick/i18n"
import legalMeta from "@/lib/pick/legal-meta.json"
import { pagesOf } from "@/lib/pick/i18n/pages"
import { budgetPlanFor, planFor, storePlan, type Plan } from "@/lib/pick/plans"
import { allPaths, alternates, budgetPlanText, pathOf, planText, resolve, storePlanText, type Page } from "@/lib/pick/route"
import { LOCS, SITE, abs, dishImg, ed, hreflangs, isLoc, type Loc } from "@/lib/pick/site"
import { MEALIME, MealimePage } from "@/components/pick/compare"
import { HomePage } from "@/components/pick/home"
import { BudgetHubPage, FactPage, budgetHubTexts, factTexts } from "@/components/pick/facts"
import { HubPage, IdeasIndexPage, PlanPage, PlansIndexPage, RecipeIndexPage, RecipePage, recipeIntro } from "@/components/pick/pages"
import PrivacyEn from "@/components/pick/legal-privacy-en"
import PrivacyEs from "@/components/pick/legal-privacy-es"
import TermsEn from "@/components/pick/legal-terms-en"
import TermsEs from "@/components/pick/legal-terms-es"
import NoticeEn from "@/components/pick/legal-notice-en"
import NoticeEs from "@/components/pick/legal-notice-es"
import SupportEn from "@/components/pick/legal-support-en"

type Props = { params: Promise<{ loc: string; path?: string[] }> }

// The weekly plans change with the ISO week: rebuild pages at most twice a day.
export const revalidate = 43200

export function generateStaticParams() {
  return LOCS.flatMap((loc) => allPaths(loc).map((path) => ({ loc, path })))
}

function texts(loc: Loc, page: Page): { title: string; description: string; absolute?: boolean; image?: string } {
  const t = dict(ed(loc).lang)
  const s = stats(loc)
  const v = { n: s.count, country: ed(loc).country }
  switch (page.type) {
    case "home":
      return { title: t.home.title, description: fill(t.home.description, v), absolute: true }
    case "recipes":
      return { title: fill(t.recipe.indexTitle, v), description: fill(t.recipe.indexDescription, v) }
    case "recipe": {
      const r = page.recipe
      const rv = { name: r.name, minutes: clock(r), price: ed(loc).money(r.price), kcal: r.kcal, protein: r.protein }
      return { title: fill(t.recipe.title, rv), description: fill(t.recipe.description, rv), image: dishImg(r.id, 640) }
    }
    case "ideas":
      return { title: t.ideas.indexTitle, description: fill(t.ideas.indexDescription, v) }
    case "hub": {
      const list = page.hub.list
      const avg = list.reduce((a, r) => a + r.price, 0) / list.length
      return {
        title: page.hub.title,
        description: fill(t.ideas.hubDescription, { ...v, title: page.hub.title, n: list.length, price: ed(loc).money(Math.round(avg * 100) / 100) }),
        image: dishImg(list[0].id, 640),
      }
    }
    case "plans":
      return { title: t.plans.indexTitle, description: fill(t.plans.indexDescription, v) }
    case "plan": {
      const x = planText(loc, page.key)
      // With the edition's extra copy, the main weekly menu states its dates, the way people search for it ("menú semanal del 30 de noviembre al…").
      const c = pagesOf(loc)
      const lead = c && page.key === "week" ? fill(c.plan.weekLead, { range: c.format.weekRange() }) : x.lead
      return { title: x.title, description: planDescription(loc, lead, planFor(loc, page.key)) }
    }
    case "budget-plan": {
      const x = budgetPlanText(loc, page.plan)
      return { title: x.title, description: planDescription(loc, x.lead, budgetPlanFor(loc, page.plan)) }
    }
    case "budget-hub":
      return budgetHubTexts(loc)
    case "fact":
      return factTexts(loc, page.doc)
    case "store-plan": {
      const x = storePlanText(loc, page.store)
      return { title: x.title, description: planDescription(loc, x.lead, storePlan(loc, page.store.slug)) }
    }
    case "compare":
      return { title: MEALIME.title, description: MEALIME.description }
    case "legal": {
      const key = `${page.doc === "legal" ? "notice" : page.doc}-${ed(loc).lang === "es" ? "es" : "en"}` as keyof typeof legalMeta
      return legalMeta[key]
    }
  }
}

// ── search snippets ─────────────────────────────────────────────────────────

/** Longest description Google shows whole; longer ones get cut mid-sentence. */
const DESC_MAX = 160
/** Longest <title> that still fits a result line with the brand suffix on it. */
const TITLE_MAX = 60

/** Keep whole sentences while they fit; only cut inside one when the first is already too long. */
function clip(text: string, max = DESC_MAX): string {
  if (text.length <= max) return text
  let out = ""
  for (const part of text.split(/(?<=[.!?])\s+/)) {
    const next = out ? `${out} ${part}` : part
    if (next.length > max) break
    out = next
  }
  if (out.length >= 90) return out
  const cut = text.slice(0, max - 1)
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`
}

/**
 * Every plan page of an edition shares one sentence of lead, so the snippet
 * adds what is unique to the page: this week's estimated total and its dishes.
 */
function planDescription(loc: Loc, lead: string, plan: Plan): string {
  const t = dict(ed(loc).lang)
  let out = lead
  const total = `${t.plans.total}${ed(loc).lang === "fr" ? "\u00a0:" : ":"} ${ed(loc).money(plan.total)}.`
  if (`${out} ${total}`.length <= DESC_MAX) out = `${out} ${total}`
  const names = [...new Set(plan.meals.map((m) => m.recipe.name))]
  let list = ""
  for (const name of names) {
    const next = list ? `${list}, ${name}` : name
    if (`${out} ${next}…`.length > DESC_MAX) break
    list = next
  }
  if (list) out = `${out} ${list}${list.split(", ").length < names.length ? "…" : "."}`
  return out
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { loc, path = [] } = await params
  if (!isLoc(loc)) return {}
  const page = resolve(loc, path)
  if (!page) return {}
  const raw = texts(loc, page)
  const brand = dict(ed(loc).lang).meta.brand
  // The layout appends " | Pick"; a title that would run past the result line
  // drops the suffix instead of being cut by Google in the middle of the dish.
  const suffixed = !raw.absolute && `${raw.title} | ${brand}`.length <= TITLE_MAX
  const x = { ...raw, description: clip(raw.description) }
  const here = pathOf(loc, path)
  const image = abs(x.image ?? "/images/pick/og.jpg")
  const size = x.image ? { width: 640, height: 640 } : { width: 1200, height: 630 }
  return {
    title: suffixed ? x.title : { absolute: x.title },
    description: x.description,
    alternates: { canonical: abs(here), languages: hreflangs(alternates(loc, page)) },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      locale: ed(loc).ogLocale,
      title: x.title,
      description: x.description,
      url: abs(here),
      images: [{ url: image, alt: x.title, ...size }],
    },
    twitter: { card: "summary_large_image", title: x.title, description: x.description, images: [image] },
  }
}

export default async function Page({ params }: Props) {
  const { loc, path = [] } = await params
  if (!isLoc(loc)) notFound()
  const page = resolve(loc, path)
  if (!page) {
    // A dish without a page (only in the app, or gone from the book) is a plain
    // 404. Thousands of ids redirecting to one index would be read as soft 404s
    // anyway, and a permanent redirect would stick in browsers and crawlers if
    // the dish joins the public sample later. The 404 page links to the sample.
    notFound()
  }
  const same = alternates(loc, page)
  switch (page.type) {
    case "home": return <HomePage loc={loc} same={same} />
    case "recipes": return <RecipeIndexPage loc={loc} same={same} />
    case "recipe": return <RecipePage loc={loc} recipe={page.recipe} same={same} />
    case "ideas": return <IdeasIndexPage loc={loc} same={same} />
    case "hub": return <HubPage loc={loc} hub={page.hub} same={same} />
    case "plans": return <PlansIndexPage loc={loc} same={same} />
    case "plan": return <PlanPage loc={loc} same={same} planKey={page.key} />
    case "store-plan": return <PlanPage loc={loc} same={same} store={page.store} />
    case "budget-plan": return <PlanPage loc={loc} same={same} budget={page.plan} />
    case "budget-hub": return <BudgetHubPage loc={loc} same={same} />
    case "fact": return <FactPage loc={loc} doc={page.doc} same={same} />
    case "compare": return <MealimePage loc={loc} same={same} />
    case "legal": {
      const es = ed(loc).lang === "es"
      if (page.doc === "privacy") return es ? <PrivacyEs /> : <PrivacyEn />
      if (page.doc === "terms") return es ? <TermsEs /> : <TermsEn />
      if (page.doc === "legal") return es ? <NoticeEs /> : <NoticeEn />
      return <SupportEn />
    }
  }
}
