// The content contract of the "extra" pages of an edition: the budget ladder
// of weekly plans and its index, the unique texts of the supermarket pages,
// the dated week, the ticket labels and the three fact pages (pricing, how
// costs are estimated, what Pick is).
//
// ── How to fill an edition (for the copywriter of a language) ───────────────
// 1. Open lib/pick/i18n/pages/<lang>.ts (de, it, nl, fr are stubs exporting
//    null). Use en.ts as the reference shape and es.ts as a second example.
// 2. Export one object of type `PagesContent`. TypeScript tells you what is
//    missing. Nothing else has to be touched: the routes, the sitemap, the
//    hreflang links, llms.txt, the footer and the ticket figures switch on by
//    themselves for every edition of that language (nl serves /nl and /be, en
//    serves /, /uk and /au, fr serves /be-fr).
// 3. Never write an amount, a currency, a count of recipes or supermarkets, a
//    subscription price or a country name in the copy. They arrive as
//    {placeholders} (strings) or as arguments (functions) and come from the
//    edition's data. The placeholders each string may use are listed next to
//    it below. An unknown {placeholder} is left visible on the page on purpose.
// 4. Slugs: `facts.slugs`, `budget.hubSlug` and `budget.slug()` are URL
//    segments in your language. Once an edition is live they must not change.
// 5. While a language has no module (null), its editions simply do not have
//    these pages: the resolver returns nothing, the footer shows the old
//    links and the plan pages show the cost by the serving.
//
// The budget ladder itself (which amounts, for how many people) is data, in
// lib/pick/plans.ts (BUDGET_LADDER). Every row there was verified against 52
// consecutive weeks: the plan must land under its cap both by the serving and
// at the checkout. The copy only names the rows; it cannot add one.
//
// No recipe data may be imported here: the footer imports these modules.

import type { Loc } from "../../site"

export type Faq = { q: string; a: string }
export type Block = { h2: string; p?: string[]; ul?: string[]; ol?: string[] }

/** The three fact pages, by what they are about (their slugs are per language). */
export const FACT_DOCS = ["pricing", "cost", "about"] as const
export type FactDoc = (typeof FACT_DOCS)[number]

/** A row of the budget ladder as the copy sees it. */
export type BudgetShape = {
  people: number
  /** Days of the week the plan covers (5 or 7). */
  nights: number
  /** Lunch and dinner each day instead of dinner only. */
  both: boolean
  /** The weekly cap, as a number in the edition's currency. */
  budget: number
}
/** Ready-made strings for the texts of a ladder row. */
export type BudgetVars = {
  /** The cap formatted for the edition: "$40", "40 €", "£40". */
  amount: string
  /** Dishes in the week (nights, or nights × 2 with lunch and dinner). */
  dishes: number
  /** dishes × people. */
  servings: number
  /** The cap divided by the servings, formatted: "$2.00". */
  perServing: string
}
export type BudgetText = {
  /** <title>. Keep it under ~58 characters. */
  title: string
  /** Lower case, like every H1 of the site. Also the link text to the page. */
  h1: string
  lead: string
  /** What the plan holds, for the table of the index page: "5 dinners for 1 person". */
  short: string
}
export type StoreRef = { slug: string; name: string }

/**
 * Placeholders of the fact pages (`facts.*`): every string there may use
 * {yearly} {weekly} (subscription prices), {perWeek} {perMonth} (the yearly
 * price spread out), {perYear} (52 × weekly), {country} (as it reads inside a
 * sentence: "the US", "España"), {n} (recipes in the edition's book), {min}
 * {max} {avg} (cost per serving in the book), {date} (last update of the
 * site, via format.date), {email}, {products} {staples} {revised} (the price
 * table: rows, pantry basics among them, month of the last revision), {sample}
 * (recipes with a page), {plans} (ready-made plans on the site), {range} (this
 * week, via format.weekRange), {stores} (how many supermarkets the edition
 * lists), {store1} {store2} {store3} (its first three chains, by name), {lo}
 * {hi} (the edition's everyday budget for two and twice that: two round
 * amounts to illustrate "a cheap week or a dear one").
 */
export type PagesContent = {
  /** Restrict the module to some editions of its language (default: all of them). */
  only?: Loc[]

  /** Dates, lists and pack sizes the way the language writes them. */
  format: {
    /** Monday to Sunday of the week `d` is in: "30 November to 6 December 2026". Use UTC getters. */
    weekRange: (d?: Date) => string
    /** "2026-11" → "November 2026". */
    month: (ym: string) => string
    /** "2026-12-02" → "2 December 2026". */
    date: (iso: string) => string
    /** "a, b and c"; with `or`, "a, b or c". */
    list: (items: string[], or?: boolean) => string
    /** A dish name inside a sentence: Spanish lowers the first letter, English keeps its title case. */
    dish: (name: string) => string
    /** An ingredient name inside a sentence ("Baby Spinach" → "baby spinach"). */
    ingredient: (name: string) => string
    /** A pack of the price table: (1000, "g") → "1 kg", (12, "piece") → "pack of 12". Units are the ones of the edition's book. */
    pack: (pack: number, unit: string) => string
  }

  /** Lines every weekly-plan page shares. */
  plan: {
    /** Eyebrow of every plan page. {range} */
    weekOf: string
    /** Lead and meta description of the main weekly plan (5 dinners for 2). {range} */
    weekLead: string
    /** Label of the headline number of a plan: the ticket in whole packs. */
    ticketHead: string
    /** Introduces the cost by the serving under the headline; the amount follows it. */
    servingsLabel: string
    /** {staples}: what the pantry basics of the week would cost. */
    ticketRest: string
    /** Link text to the page that explains the method. */
    how: string
    scaleTitle: string
    /** After "2 people · ": names the ticket figure. */
    scaleTicket: string
    /** {price} */
    scaleServings: string
    scaleNote: string
    /** Heading of the links to the fact pages under a plan. */
    factLinks: string
  }

  budget: {
    /** Slug of the page that lists every budget plan, under the plans section. */
    hubSlug: string
    /** URL slug of a ladder row. Must be unique per row and never equal a fixed plan slug. */
    slug: (p: BudgetShape) => string
    /** Texts of a ladder row; null = this row has no page in this language. */
    text: (p: BudgetShape, v: BudgetVars) => BudgetText | null
    /** `short` of the two budget plans every edition has. {nights} {people} */
    shortFixed: string
    /**
     * Questions added to a budget plan page. {budget} {total} (servings cost)
     * {ticket} {staples} {leftover} {people} {n} (dishes).
     */
    page: {
      faqTill: string; faqTillA: string
      /** Shown on plans for one person. */
      faqOne: string; faqOneA: string
      /** Shown on plans for four or more. */
      faqFamily: string; faqFamilyA: string
      /** Shown on lunch-and-dinner plans. */
      faqLunch: string; faqLunchA: string
    }
    /**
     * The index of budget plans. {n} (plans listed) {min} {max} (lowest and
     * highest cap) {households} ("1, 2 or 4") {range} {country} {cheapName}
     * {cheapTicket} {perName} {perPrice} {yearly} {weekly}.
     */
    hub: {
      title: string
      description: string
      h1: string
      lead: string
      tableTitle: string
      cols: { menu: string; what: string; cap: string; servings: string; ticket: string; per: string }
      /** Ends just before the link to the method page. */
      tableNote: string
      readTitle: string
      read: string[]
      pickTitle: string
      pick: string[]
      faq: Faq[]
    }
  }

  /**
   * Supermarket pages. Nothing here may state a fact about a chain: the lines
   * are about the shopper. {store} {dishes} {lines} (products on the list)
   * {aisle} {aisleCount} {ticket} {people} ("2 people") {country}
   * {ingredients} {t1} {t2} {t4} (ticket for 1, 2, 4) {s1} {s2} {s4} (servings cost).
   */
  store: {
    /**
     * First sentence of a chain's page. `index` is the chain's position in the
     * edition's list: a language can keep a pool of lines and deal them out, or
     * write one per slug. Return undefined for no opener.
     */
    opening: (store: StoreRef, index: number, loc: Loc) => string | undefined
    introMenu: string
    introList: string
    faqPrices: string; faqPricesA: string
    faqShop: string; faqShopA: string
    faqPeople: string; faqPeopleA: string
  }

  /** The three fact pages. Placeholders: see the list above `PagesContent`. */
  facts: {
    /** URL slug of each page, right under the edition's prefix. */
    slugs: Record<FactDoc, string>
    /** Link label of each page: footer, breadcrumbs, "read on" lists. */
    nav: Record<FactDoc, string>
    /** App Store campaign token of each page (letters and dashes). */
    ct: Record<FactDoc, string>
    /** Heading of the links at the foot of a fact page. */
    moreTitle: string

    pricing: {
      title: string
      description: string
      eyebrow: string
      h1: string
      lead: string
      updated: string
      plansTitle: string
      cols: { plan: string; price: string; trial: string; equals: string }
      /** `price`: {yearly} / {weekly} with its period. `equals`: {perWeek} / {perYear}. */
      yearly: { name: string; price: string; trial: string; equals: string }
      weekly: { name: string; price: string; trial: string; equals: string }
      plansNote: string
      blocks: Block[]
      faqTitle: string
      faq: Faq[]
    }

    /** Extra placeholders in `faq`: {t1} {t2} {s1} {s2} (this week's plan for 1 and 2 people). */
    cost: {
      title: string
      description: string
      eyebrow: string
      h1: string
      lead: string
      updated: string
      shortTitle: string
      short: string[]
      twoTitle: string
      two: string[]
      exampleTitle: string
      /** {dishes} (names of this week's dishes) {count} (how many). */
      example: string
      exampleCols: { people: string; servings: string; ticket: string; staples: string; leftover: string }
      /** Ends just before the link to this week's plan. */
      exampleNote: string
      stepsTitle: string
      steps: string[]
      tableTitle: string
      table: string
      tableCols: { product: string; pack: string; price: string }
      /**
       * Rows of the price table to show and pantry basics to name, by ingredient
       * name, per edition. Without them the page shows the products the
       * edition's book uses most.
       */
      tableSample?: Partial<Record<Loc, string[]>>
      stapleSample?: Partial<Record<Loc, string[]>>
      staplesTitle: string
      /** {names} (a few pantry basics). */
      staplesBody: string
      notTitle: string
      not: string[]
      errorTitle: string
      error: string[]
      webTitle: string
      web: string[]
      faqTitle: string
      faq: Faq[]
    }

    about: {
      title: string
      description: string
      eyebrow: string
      h1: string
      lead: string
      updated: string
      factsTitle: string
      /** [label, value] rows. */
      facts: [string, string][]
      blocks: Block[]
      compareTitle: string
      /** `what` is the (visually hidden) header of the first column. */
      compareCols: { what: string; web: string; app: string }
      /** [what, on the website, in the app] */
      compare: [string, string, string][]
      forTitle: string
      forYes: string[]
      forNoTitle: string
      forNo: string[]
      faqTitle: string
      faq: Faq[]
    }
  }

  /** The 404 page. */
  notFound: { title: string; lead: string }
}
