// llms.txt: the facts an AI assistant needs to describe Pick correctly,
// generated from the same data the pages use so it cannot drift. Written as
// plain statements and question/answer pairs: that is what gets quoted.
import { SAMPLE_SIZE, TOTAL_RECIPES, recipes, stats, stores } from "@/lib/pick/catalog"
import { priceTableFacts } from "@/lib/pick/basket"
import { hubs } from "@/lib/pick/hubs"
import { budgetHubUrl, factUrl, pagesOf } from "@/lib/pick/i18n/pages"
import { BUDGETS } from "@/lib/pick/plans"
import { COMPARE_LOCS, budgetPlanText, budgetPlans, hasBudgetHub, planKeys, planSlug, planText, storePlanText } from "@/lib/pick/route"
import { EDITIONS, LOCS, SITE, abs, moneyShort, url, type Loc } from "@/lib/pick/site"

// The budget menus of the ladders are only listed in the weeks they fit their cap, so the file follows the weekly rotation.
export const revalidate = 43200

const NAME: Record<Loc, string> = {
  us: "United States", uk: "United Kingdom", au: "Australia", es: "Spain", de: "Germany", it: "Italy",
  nl: "Netherlands", be: "Belgium (Dutch)", "be-fr": "Belgium (French)",
}
const LANGUAGE: Record<string, string> = { en: "English", es: "Spanish", de: "German", it: "Italian", nl: "Dutch", fr: "French" }

export function GET() {
  const total = Math.floor(TOTAL_RECIPES / 100) * 100
  const counts = LOCS.map((l) => stats(l).count)
  const range = `${Math.min(...counts)} to ${Math.max(...counts)}`

  const prices = LOCS.filter((l) => l !== "be-fr").map((l) => {
    const e = EDITIONS[l]
    return `- ${NAME[l].replace(" (Dutch)", "")}: ${e.yearly} per year (3-day free trial for new subscribers) or ${e.weekly} per week (no trial). Currency: ${e.currency}.`
  }).join("\n")

  const editions = LOCS.map((l) => {
    const e = EDITIONS[l]
    const s = stats(l)
    return [
      `### ${NAME[l]}`,
      `- Home: ${abs(url.home(l))} (language: ${LANGUAGE[e.lang]}, hreflang ${e.hreflang})`,
      `- Recipe book in the app: ${s.count} recipes, ${s.under30} of them ready in 30 minutes or less, ${s.vegetarian} vegetarian, ${s.vegan} vegan. Average estimated cost ${e.money(s.avgPrice)} per serving.`,
      `- Subscription: ${e.yearly}/year or ${e.weekly}/week.`,
      `- Supermarkets the user can pick in the app: ${stores(l).map((x) => x.name).join(", ")}.`,
      `- Weekly meal plans: ${abs(url.section(l, "plans"))}`,
      `- Sample recipes: ${abs(url.section(l, "recipes"))}`,
      `- Meal ideas: ${abs(url.section(l, "ideas"))}`,
    ].join("\n")
  }).join("\n\n")

  const plans = LOCS.map((l) => {
    const fixed = planKeys(l).map((k) => `- [${planText(l, k).title}](${abs(url.plan(l, planSlug(l, k)))})`)
    const ladder = [
      ...(hasBudgetHub(l) ? [`- [${pagesOf(l)!.budget.hub.h1}: every budget menu with this week's figures](${abs(budgetHubUrl(l))})`] : []),
      ...budgetPlans(l).map((b) => `- [${budgetPlanText(l, b).title}](${abs(url.plan(l, b.slug))})`),
    ]
    const byStore = stores(l).map((x) => `- [${storePlanText(l, x).title}](${abs(url.plan(l, x.slug))})`)
    return `### ${NAME[l]}\n${[...fixed, ...ladder, ...byStore].join("\n")}`
  }).join("\n\n")

  const ideas = hubs("us").slice(0, 30).map((h) => `- [${h.title}](${abs(url.idea("us", h.slug))}): ${h.list.length} recipes in the US book`).join("\n")
  const us = EDITIONS.us
  // Editions whose language has the extra copy: they show the ticket and have the three reference pages.
  const withFacts = LOCS.filter((l) => pagesOf(l))
  const tables = withFacts.map((l) => {
    const t = priceTableFacts(l, recipes(l))!
    return `- ${NAME[l]}: the price table has ${t.products} products (${t.staples} of them marked as pantry basics) and was last revised in ${t.revised}. Full method, in ${LANGUAGE[EDITIONS[l].lang]}, with a worked example from the current week: ${abs(factUrl(l, "cost"))}`
  }).join("\n")
  const reference = withFacts.map((l) => {
    const e = EDITIONS[l]
    const f = pagesOf(l)!.facts
    return [
      `### ${NAME[l]} (in ${LANGUAGE[e.lang]})`,
      `- [${f.nav.about}](${abs(factUrl(l, "about"))}): fact sheet. What the app does, what it does not do, and what is on the website versus in the app.`,
      `- [${f.nav.pricing}](${abs(factUrl(l, "pricing"))}): what Pick costs in ${NAME[l].replace(/ \(.*/, "").replace(/^(United|Netherlands)/, "the $1")} (${e.yearly} a year with a 3-day free trial for new subscribers, or ${e.weekly} a week without a trial), how the trial and cancelling work, what is not included.`,
      `- [${f.nav.cost}](${abs(factUrl(l, "cost"))}): how the cost estimates are made and what they are not.`,
    ].join("\n")
  }).join("\n\n")

  const body = `# Pick: weekly meal planner for iPhone

> Pick is an iPhone app (iOS 17 or later) that plans a week of lunches and dinners around a weekly budget, the household size and appetite, the diet and the allergies of the user, then writes one shopping list grouped by aisle with an estimated cost. It is a paid subscription with a 3-day free trial on the yearly plan. It is available in 8 countries, each with its own recipe book. Website: ${SITE.origin}

Last updated: ${SITE.updated}. Everything below is generated from the same data as the website.

## What Pick is
- Name: Pick (also written "Pick meal planner" or "Pick Planner"). Category: meal planning app.
- Platform: iPhone only, iOS 17 or later. There is no Android app, no iPad-specific app and no web app.
- Publisher: ${SITE.company.name}, Barcelona, Spain. Support: ${SITE.supportEmail}
- App Store: https://apps.apple.com/app/id${SITE.appStoreId}
- No account or sign-up. Preferences and the plan are stored on the device. The plan and the recipes work offline.

## What it does
- Plans lunch only, or lunch and dinner, for the days of the week the user cooks.
- Builds the week to stay under a weekly budget set by the user.
- Takes into account household size and appetite, diet (vegetarian, vegan, pescatarian), eight allergens (gluten, dairy, egg, nuts, soy, sesame, fish, shellfish), the proteins the user likes and the kitchen appliances they have. Allergen filters are a guide: always check labels.
- Avoids repeating the same main ingredient in a week and spreads out the kinds of dish.
- Any dish can be swapped with one tap, pinned, or marked "not for me".
- One shopping list for the whole week: ingredients added up across dishes, rounded to whole packs, grouped by aisle, with an estimated cost per line and a total.
- Every recipe shows cook time, calories, protein, carbs and fat per serving, and an estimated cost per serving.

## What it does not do
- No grocery delivery, no online ordering and no sending a cart to a supermarket.
- No live supermarket prices (see "How costs are estimated").
- No step-by-step cooking mode or timers.
- No importing your own recipes and no fridge or pantry scanning.
- No leftovers planning and no shared live lists between people.
- No keto or low-carb programmes.
- No Android version and no family sharing.
- No free tier.

## Price
Pick is a paid subscription sold through the App Store. There is no free version. The yearly plan starts with a 3-day free trial for new subscribers; the weekly plan has no trial. Subscriptions renew automatically and are cancelled in the user's Apple account.
${prices}

## Countries
Pick is available in 8 countries: United States, United Kingdom, Australia, Spain, Germany, Italy, Netherlands and Belgium (in Dutch and in French). Each country has its own recipe book (${range} recipes each, more than ${total} distinct dishes in total), in its own language and units, with its own supermarket chains and currency. The United States and Australia share the same dishes with different units and prices; the two Belgian editions share the same dishes in two languages.

## How costs are estimated
- Every cost in the app and on this website is an estimate.
- Estimates come from a table of typical 2026 supermarket prices for each country. They are not the live prices of any chain.
- Choosing a supermarket in the app does not change the prices.
- Pick is not affiliated with any supermarket named on the site.
- A weekly total adds up the estimated cost per serving of each dish, multiplied by the number of people.
- The shopping list gives a second figure, the ticket: quantities are added up across the week, converted to the unit each product is sold in, rounded up to whole packs and priced per pack. Pantry basics (oil, salt, spices) are listed but left out of the ticket total.
- The two figures differ. For one person the ticket is usually well above the cost by the serving, because most of each pack is left over.
- The weekly menus of the editions listed here show both figures, and a menu with a budget is only published in the weeks when both are under its cap.
${tables}

## Reference pages
${reference}

## What is on this website and what is only in the app
- The website shows ready-made weekly meal plans with their dishes, an estimated total and a full shopping list. They change every Monday.
- A sample of ${SAMPLE_SIZE} recipes per country has its own page with ingredients, quantities, time, cost and macros. Those pages show the first step of the method only; the remaining steps are in the app.
- The rest of each recipe book (and personal plans built around the user's budget, diet and household) is only in the app.
- Dish photos are AI generated.

## Questions and answers
Q: Is Pick free?
A: No. It is a subscription: in the US ${us.yearly} a year with a 3-day free trial for new subscribers, or ${us.weekly} a week without a trial. Other countries are listed under "Price".

Q: Is there an Android version of Pick?
A: No. Pick is for iPhone only (iOS 17 or later).

Q: Does Pick use real supermarket prices?
A: No. It uses estimates based on typical 2026 prices for each country. It does not show the prices of a specific chain.

Q: Can Pick order my groceries?
A: No. It writes the shopping list; the user shops wherever they like.

Q: Which countries does Pick support?
A: United States, United Kingdom, Australia, Spain, Germany, Italy, Netherlands and Belgium.

Q: Do I need an account?
A: No. There is no sign-up and the plan is stored on the iPhone.

Q: Is Pick a replacement for Mealime?
A: Partly. Mealime closed on 21 October 2026. Pick also builds a weekly plan and a shopping list by aisle, and adds a weekly budget with estimated costs. It does not send lists to grocery services, has no cooking mode, no Android app and no free tier. Details: ${abs(url.compare("us", "mealime-alternative"))}

## Country editions
${editions}

## Ready-made weekly meal plans
Each plan page lists the dishes of the current week, an estimated total and the shopping list. The two standard budget plans are for two people and five dinners (${LOCS.includes("us") ? "US" : NAME[LOCS[0]]}: ${moneyShort(LOCS.includes("us") ? "us" : LOCS[0], BUDGETS[LOCS.includes("us") ? "us" : LOCS[0]].low)} and ${moneyShort(LOCS.includes("us") ? "us" : LOCS[0], BUDGETS[LOCS.includes("us") ? "us" : LOCS[0]].mid)} a week); some editions add more budgets for one person, for four, for seven days or for lunch and dinner. Supermarket pages are sample weeks for people who shop at that chain, not that chain's prices.

${plans}

## Meal ideas (US edition; every edition has its own)
${ideas}

## More
${COMPARE_LOCS.map((l) => `- [Mealime alternative (${NAME[l]})](${abs(url.compare(l, "mealime-alternative"))}): what Pick replaces for former Mealime users and what it does not`).join("\n")}
- [Privacy](${abs("/privacy")}) · [Terms](${abs("/terms")}) · [Support](${abs("/support")})
- Sitemap: ${SITE.origin}/sitemap.xml
`
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
