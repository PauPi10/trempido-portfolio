// The extra pages of an edition (budget ladder, fact pages, ticket labels…):
// one content module per language, null while its copy is not written.
// The contract and the guide for copywriters are in ./types.ts.

import { ed, langOf, seg, type Lang, type Loc } from "../../site"
import { de } from "./de"
import { en } from "./en"
import { es } from "./es"
import { fr } from "./fr"
import { it } from "./it"
import { nl } from "./nl"
import type { FactDoc, PagesContent } from "./types"

export { FACT_DOCS } from "./types"
export type { Block, BudgetShape, BudgetText, BudgetVars, FactDoc, Faq, PagesContent, StoreRef } from "./types"

const BY_LANG: Record<Lang, PagesContent | null> = { en, es, de, it, nl, fr }

/** The content of an edition's extra pages, or null when its language has none yet. */
export function pagesOf(loc: Loc): PagesContent | null {
  const c = BY_LANG[langOf(loc)]
  return c && (!c.only || c.only.includes(loc)) ? c : null
}

/** URL of a fact page of an edition that has them. */
export const factUrl = (loc: Loc, doc: FactDoc) => `${ed(loc).prefix}/${pagesOf(loc)!.facts.slugs[doc]}`

/** URL of the index of budget plans of an edition that has it. */
export const budgetHubUrl = (loc: Loc) => `${ed(loc).prefix}/${seg(loc, "plans")}/${pagesOf(loc)!.budget.hubSlug}`
