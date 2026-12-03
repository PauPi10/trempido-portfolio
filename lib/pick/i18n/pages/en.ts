// English copy of the extra pages (see ./types.ts for the contract). It serves
// three editions (the US at "/", /uk and /au), so nothing here names a
// currency, an amount, a chain or a country: those arrive as {placeholders}
// from the edition's data. Wording is kept neutral between the three: no word
// that is spelled two ways (favourite, flavour, programme), "supermarket" and
// "the shopping" rather than "store"/"shop", "shopping total" rather than
// "checkout"/"till", "kitchen staples" rather than "pantry basics" (Pantry is
// also the name of an aisle), no "cart", "trolley", "can" or "tin".
//
// This is the reference shape for the other languages.
//
// No recipe data here, so the footer can import the module.

import type { Loc } from "../../site"
import type { BudgetShape, BudgetText, BudgetVars, PagesContent } from "./types"

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

/** "30 November to 6 December 2026": Monday to Sunday of the week `d` is in. */
function weekRange(d = new Date()) {
  const mon = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  mon.setUTCDate(mon.getUTCDate() - ((mon.getUTCDay() + 6) % 7))
  const sun = new Date(mon)
  sun.setUTCDate(mon.getUTCDate() + 6)
  const m1 = MONTHS[mon.getUTCMonth()], m2 = MONTHS[sun.getUTCMonth()]
  const y1 = mon.getUTCFullYear(), y2 = sun.getUTCFullYear()
  const from = y1 !== y2 ? `${mon.getUTCDate()} ${m1} ${y1}` : m1 !== m2 ? `${mon.getUTCDate()} ${m1}` : `${mon.getUTCDate()}`
  return `${from} to ${sun.getUTCDate()} ${m2} ${y2}`
}

const month = (ym: string) => {
  const [y, m] = ym.split("-").map(Number)
  return `${MONTHS[m - 1]} ${y}`
}

const list = (items: string[], or = false) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${or ? "or" : "and"} ${items[items.length - 1]}`

// ── the budget ladder ───────────────────────────────────────────────────────
// One set of texts per kind of week (dinners or lunch and dinner, 5 or 7
// days), written so the household and the amount drop in. The first sentence
// of each lead doubles as the meta description, so it has to stand alone.

const WORDS: Record<number, string> = { 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 10: "ten", 14: "fourteen" }
const word = (n: number) => WORDS[n] ?? String(n)
/** "one", "two", "a family of four", "6 people" */
const who = (n: number) => (n <= 2 ? word(n) : n === 4 ? "a family of four" : `${n} people`)
/** The same inside a title or an H1: "one", "two", "4", "6" */
const whoShort = (n: number) => (n <= 2 ? word(n) : String(n))

function budgetSlug(p: BudgetShape) {
  const kind = p.both ? (p.nights === 7 ? "7-day" : "lunch-and-dinner") : p.nights === 7 ? "7-dinners" : "budget"
  const tail = p.people === 1 ? "-for-one" : p.people === 2 ? "" : p.people === 4 ? "-family-of-4" : `-for-${p.people}`
  return `${kind}-${p.budget}${tail}`
}

function budgetText(p: BudgetShape, v: BudgetVars): BudgetText {
  const w = who(p.people)
  const n = whoShort(p.people)
  const family = p.people >= 4
  if (!p.both && p.nights === 5) {
    if (p.people === 1) {
      return {
        title: `Meal plan for one under ${v.amount}: 5 cheap dinners`,
        h1: `meal plan for one under ${v.amount}`,
        lead: `Five dinners for one person, planned so that the estimated shopping total for the whole week stays under ${v.amount}. Packs are sized for more than one, so there are two figures below: what the food you eat costs, and what it costs to buy it.`,
        short: "5 dinners for 1",
      }
    }
    return {
      title: family ? `Family meal plan under ${v.amount}: 5 dinners for ${p.people}` : `Meal plan for ${n} under ${v.amount} a week`,
      h1: family ? `family meal plan for ${p.people} under ${v.amount}` : `meal plan for ${n} under ${v.amount}`,
      lead: `Five weeknight dinners for ${w} on a budget of ${v.amount}. That's ${v.servings} servings, so the week has to average under ${v.perServing} a serving. This week it does.`,
      short: `5 dinners for ${p.people}`,
    }
  }
  if (!p.both) {
    return {
      title: family ? `${p.nights} family dinners under ${v.amount}: meal plan for ${p.people}` : `${p.nights} dinners for ${w} under ${v.amount}: a week's meal plan`,
      h1: `${p.nights} dinners for ${n} under ${v.amount}`,
      lead: `A different dinner every night from Monday to Sunday, for ${w}, with an estimated shopping total under ${v.amount}. One list covers all ${word(p.nights)}.`,
      short: `${p.nights} dinners for ${p.people}`,
    }
  }
  if (p.nights === 5) {
    return {
      title: `Lunch and dinner meal plan for ${n} under ${v.amount}`,
      h1: `lunch and dinner for ${n} under ${v.amount}`,
      lead: `Lunch and dinner from Monday to Friday for ${w}: ${word(v.dishes)} dishes, one shopping list and an estimated shopping total under ${v.amount}.`,
      short: `Lunch and dinner, 5 days, for ${p.people}`,
    }
  }
  return {
    title: family ? `${p.nights}-day family meal plan for ${p.people} under ${v.amount}` : `${p.nights}-day meal plan for ${w} under ${v.amount}`,
    h1: `${p.nights}-day meal plan for ${n} under ${v.amount}`,
    lead: `Every lunch and dinner of the week for ${w}: ${word(v.dishes)} dishes, ${v.servings} servings and one shopping list, with an estimated shopping total under ${v.amount}.`,
    short: `Lunch and dinner, ${p.nights} days, for ${p.people}`,
  }
}

// ── supermarket pages ───────────────────────────────────────────────────────
// A pool of opening lines about the shopper, never about the chain. Each
// edition deals them out from a different starting point, so a chain that
// exists in two countries does not open with the same sentence in both.

const OPENINGS = [
  "If {store} is where you do the weekly shopping, here are the week's dinners, decided before you walk in.",
  "A week of dinners for people who shop at {store}, with the list written before you leave the house.",
  "Shop at {store}? Here's the week already planned: five dinners and one list you can get through in a single trip.",
  "If {store} is your usual supermarket, this plan takes care of the two tiring parts: deciding what to cook and working out what to buy.",
  "This week's dinners for {store} shoppers, with everything they need on one list.",
  "A plan for the big weekly trip to {store}: the dinners chosen and the quantities already added up.",
  "If you shop at {store}, here's a week of dinners and the full list, so there's no doubling back for the thing you forgot.",
  "For people who do their shopping at {store}: the week's dinners settled and the quantities worked out.",
  "A weekly meal plan for anyone heading to {store}: five dinners, one list and nothing left to improvise.",
  "If you do your shopping at {store}, these are the week's dinners, with the list sorted so you can go aisle by aisle.",
  "Dinner for the week, for people who shop at {store}: what to cook each night and what to put on the list.",
  "For {store} shoppers: a week of dinners with the list already written and an estimate of what it comes to.",
  "If {store} is your weekly stop, here's a week of dinners and a list short enough to keep the trip quick.",
  "A plan for people who shop at {store}: the week's dinners sorted and the list in aisle order.",
  "Going to {store} this week? Here are five dinners to cook and the one list that covers them all.",
  "A week of dinners for the {store} run, planned so that one trip is enough.",
]
const OPENING_START: Partial<Record<Loc, number>> = { us: 0, uk: 5, au: 10 }

// ── the contract ────────────────────────────────────────────────────────────

export const en: PagesContent = {
  format: {
    weekRange,
    month,
    date: (iso) => {
      const [y, m, d] = iso.split("-").map(Number)
      return `${d} ${month(`${y}-${m}`)}`
    },
    list,
    dish: (name) => name,
    ingredient: (name) => name.toLowerCase(),
    pack: (pack, unit) => {
      if (unit === "g" && pack >= 1000) return `${pack / 1000} kg`
      if (unit === "ml" && pack >= 1000) return `${pack / 1000} L`
      if (unit === "piece") return pack === 1 ? "sold singly" : `pack of ${pack}`
      if (unit === "clove") return pack === 1 ? "1 clove" : `${pack} cloves`
      return `${pack} ${unit}`
    },
  },

  plan: {
    weekOf: "Week of {range}",
    weekLead: "This week's meal plan ({range}): five dinners for two, with the estimated cost and the full shopping list.",
    ticketHead: "Estimated shopping total",
    servingsLabel: "Cost of the servings alone:",
    ticketRest: "Kitchen staples are not in the shopping total ({staples} if you bought every one new).",
    how: "How we estimate cost",
    scaleTitle: "The same week for other households",
    scaleTicket: "estimated shopping total",
    scaleServings: "{price} for the servings alone",
    scaleNote:
      "The big number is the estimated shopping total. It counts whole packs, which is why cooking for one doesn't cost half of cooking for two. The small number is the cost of the servings alone: only the food that ends up on the plate.",
    factLinks: "More about Pick",
  },

  budget: {
    hubSlug: "budget",
    slug: budgetSlug,
    text: budgetText,
    shortFixed: "{nights} dinners for {people}",
    page: {
      faqTill: "Is {budget} what I'll actually pay?",
      faqTillA:
        "It's an estimate, not a guaranteed price. This week the servings in this plan add up to {total}, and the shopping total, counted in whole packs, comes to {ticket}. Both are under {budget}. The kitchen staples the plan uses (oil, salt, spices) aren't in that total: buying every one of them new would add {staples}. What you really pay depends on your supermarket and on the week.",
      faqOne: "Why does cooking for one cost more per serving?",
      faqOneA:
        "Pack sizes. A recipe needs a handful of rice and the supermarket sells it by the bag. This week the servings in this plan cost {total}, but the shopping total rises to {ticket} because you have to buy whole packs. What's left over ({leftover}) stays in your kitchen for next week.",
      faqFamily: "Are these adult servings?",
      faqFamilyA:
        "Yes. Every dish is worked out for {people} adult servings. In the app you set how many people you cook for and how much they eat, and the quantities and the cost are recalculated to match.",
      faqLunch: "Do lunch and dinner share one shopping list?",
      faqLunchA:
        "Yes. All {n} dishes of the week go on a single list with the quantities added up. If two dishes use onion, onion appears once, with the total.",
    },
    hub: {
      title: "Budget meal plans: {n} cheap weekly plans from {min}",
      description:
        "{n} cheap weekly meal plans from {min} to {max}, for {households} people. Each one has its dishes, a shopping list and this week's estimated shopping total.",
      h1: "budget meal plans",
      lead: "{n} cheap meal plans for the week, ready to cook, from {min} to {max}, for {households} people. Each one comes with its dishes, its shopping list and an estimate of what the shopping will come to.",
      tableTitle: "Every budget plan this week",
      cols: { menu: "Plan", what: "What it covers", cap: "Budget", servings: "Cost of the servings", ticket: "Est. shopping total", per: "Per serving" },
      tableNote:
        "Figures for the week of {range}, worked out from typical supermarket prices in {country}. They are not the prices of any one chain. The plans change every Monday, and a plan is only published in a week when it fits its budget.",
      readTitle: "How to read the two figures",
      read: [
        "The cost of the servings is what the food on the plate is worth: the rice the recipe uses, not the whole bag.",
        "The estimated shopping total is what you spend to cook the plan: the quantities for the whole week, added up and rounded up to whole packs. Kitchen staples (oil, salt, spices) are left out, because nobody buys them every week.",
        "On these plans the budget holds for both. A plan only appears here if, that week, the servings and the shopping total both come in under it.",
      ],
      pickTitle: "Which one to choose",
      pick: [
        "If you only want dinner sorted from Monday to Friday, start with the 5-dinner plans. They have the lowest budgets.",
        "If you cook at midday and in the evening, go for a lunch and dinner plan: every dish of the week goes on a single shopping list.",
        "If you live alone, look at the shopping total rather than the servings. For one person the two figures are furthest apart.",
      ],
      faq: [
        {
          q: "What is the cheapest weekly meal plan this week?",
          a: "This week the lowest shopping total is “{cheapName}”: an estimated {cheapTicket} in whole packs. The cheapest per serving is “{perName}”, at {perPrice} on average.",
        },
        {
          q: "Do these plans work at any supermarket?",
          a: "Yes. The recipes use everyday products and the list is grouped by aisle, so it works wherever you shop. What changes is the price: these figures are estimates from typical prices in {country}, not the prices of any chain.",
        },
        {
          q: "Can I get a plan for a different budget or a different household?",
          a: "The plans on this website are fixed. In the Pick app you set your weekly budget, how many you cook for, your diet and your allergies, and it builds the week around them. Pick is a paid app: {yearly} a year with a 3-day free trial for new subscribers, or {weekly} a week with no trial.",
        },
      ],
    },
  },

  store: {
    opening: (s, index, loc) => {
      const line = OPENINGS[(index + (OPENING_START[loc] ?? 0)) % OPENINGS.length]
      return line.replace("{store}", s.name)
    },
    introMenu: "On the menu this week: {dishes}.",
    introList:
      "Leaving out kitchen staples, the list comes to {lines} products, and the longest section is {aisle}, with {aisleCount}. The estimated shopping total for {people} is {ticket}, worked out from typical prices in {country}, not from the prices at {store}.",
    faqPrices: "Are these {store} prices?",
    faqPricesA:
      "No. They are estimates from a single table of typical supermarket prices in {country}, the same table for every chain. Pick doesn't look up prices at {store} and isn't affiliated with {store}. This week's shopping total ({ticket} for {people}) is a guide, not what you'll be charged.",
    faqShop: "Can I cook this plan shopping only at {store}?",
    faqShopA:
      "Very likely. The plan uses everyday products such as {ingredients}, and the list is grouped by aisle so it works with any layout. We don't check what any chain stocks, so now and then a product may come in a different size or need swapping for something similar.",
    faqPeople: "How much does this meal plan cost for 1, 2 or 4 people?",
    faqPeopleA:
      "With this week's dishes, the estimated shopping total is {t1} for one person, {t2} for two and {t4} for four. It doesn't simply double, because you buy whole packs. The servings alone, meaning only the food that gets eaten, cost {s1}, {s2} and {s4}.",
  },

  facts: {
    slugs: { pricing: "pricing", cost: "how-we-estimate-cost", about: "what-is-pick" },
    nav: { about: "What is Pick", pricing: "Pricing", cost: "How we estimate cost" },
    ct: { pricing: "pricing", cost: "cost", about: "about" },
    moreTitle: "Keep reading",

    pricing: {
      title: "Pick pricing in {country}: {yearly} a year or {weekly} a week",
      description:
        "Pick costs {yearly} a year with a 3-day free trial for new subscribers, or {weekly} a week with no trial. What you get, how to cancel and what isn't included.",
      eyebrow: "Pricing in {country}",
      h1: "what pick costs",
      lead: "Pick is a paid app for iPhone. In {country} it costs {yearly} a year, with a 3-day free trial if you have never subscribed before, or {weekly} a week with no trial. There is no free version.",
      updated: "Prices as listed on the App Store on {date}. If the App Store shows you a different price, the App Store's price is the one that applies.",
      plansTitle: "The two plans",
      cols: { plan: "Plan", price: "Price", trial: "Free trial", equals: "What that works out to" },
      yearly: { name: "Yearly", price: "{yearly} a year", trial: "3 days, new subscribers only", equals: "About {perWeek} a week" },
      weekly: { name: "Weekly", price: "{weekly} a week", trial: "None", equals: "{perYear} if you keep it for 52 weeks" },
      plansNote: "Both plans unlock exactly the same app. Only the billing period and the trial differ. There is no monthly plan and no one-time purchase.",
      blocks: [
        {
          h2: "How the 3-day free trial works",
          ol: [
            "Today: you start the trial on the yearly plan. Your week is planned, your shopping list is written and the whole recipe book is open.",
            "Day 2: if you allowed notifications, Pick reminds you that the trial is about to end.",
            "Day 3: the subscription starts and Apple charges you {yearly}. Cancel before then and you pay nothing.",
          ],
          p: [
            "The trial is for people subscribing to Pick for the first time. To stop it from turning into a paid subscription, cancel at least 24 hours before it ends. The weekly plan has no trial: you are charged when you subscribe.",
          ],
        },
        {
          h2: "How you pay and how you cancel",
          p: [
            "The subscription is billed and managed by Apple. It is charged to your Apple account and renews automatically at the end of each period until you cancel.",
            "To cancel, open Settings on your iPhone, tap your name, then Subscriptions, then Pick, then Cancel Subscription. Do it at least 24 hours before the renewal date. Deleting the app does not cancel the subscription. After you cancel, you keep access until the end of the period you have already paid for.",
            "Refunds are handled by Apple too, at reportaproblem.apple.com. Pick cannot refund an App Store charge itself.",
          ],
        },
        {
          h2: "What you get",
          ul: [
            "Your week planned: lunch, or lunch and dinner, on the days you cook.",
            "A plan built around your weekly budget, the size of your household and how much you eat.",
            "Diet filters (vegetarian, vegan, pescatarian) and filters for eight allergens. The allergen filter is a guide: always check the label.",
            "The whole recipe book for {country}: {n} recipes with every step, the time, the estimated cost and the macros per serving.",
            "One tap to swap any dish, pin the ones you like and rule out the ones that are not for you.",
            "One shopping list: quantities added up, whole packs, grouped by aisle, with an estimated cost.",
            "No account and no sign-up. The plan and the recipes work offline.",
          ],
        },
        {
          h2: "What you don't get",
          ul: [
            "A free version. Without a trial or an active subscription the app can't be used.",
            "An Android app. Pick is for iPhone only, on iOS 17 or later.",
            "Online ordering. Pick doesn't place an order with a supermarket or send your list to one.",
            "The prices of a particular chain. Costs are estimates.",
            "A cooking mode with timers, fridge scanning or a way to import your own recipes.",
            "Family Sharing. The subscription can't be shared through it.",
          ],
        },
      ],
      faqTitle: "Questions about the price",
      faq: [
        { q: "Is Pick free?", a: "No. Pick is a subscription: {yearly} a year with a 3-day free trial for new subscribers, or {weekly} a week with no trial. There is no free version." },
        { q: "Am I charged for downloading the app?", a: "No. Downloading Pick from the App Store costs nothing, and the app shows you a preview of your week before it asks you to pay. To use it you have to start the 3-day free trial of the yearly plan or subscribe." },
        { q: "How much is Pick per month?", a: "There is no monthly plan. The yearly plan is {yearly}, which works out to about {perMonth} a month. The other plan is weekly: {weekly} every week." },
        { q: "How do I cancel the trial or the subscription?", a: "On your iPhone, open Settings, tap your name, then Subscriptions, then Pick, then Cancel Subscription. Do it at least 24 hours before the trial or the current period ends so that it doesn't renew. Deleting the app does not cancel it." },
        { q: "Can I get a refund?", a: "Refunds for App Store purchases are handled by Apple. You can request one at reportaproblem.apple.com." },
        { q: "Can I share the subscription with my family?", a: "No. The Pick subscription can't be shared through Family Sharing." },
        { q: "Is the price the same in other countries?", a: "Not always. In {country} it is {yearly} a year or {weekly} a week. Other countries are priced in their own currency. The price that applies is the one the App Store shows you." },
        { q: "Which plan makes more sense?", a: "It depends on how long you'll use it. The yearly plan works out to about {perWeek} a week and is the only one with a trial. The weekly plan is {weekly} every week, which suits you if you want Pick for a short while without paying for a year." },
      ],
    },

    cost: {
      title: "How Pick estimates the cost of a weekly meal plan",
      description:
        "Where Pick's costs come from: its own table of typical prices in {country}, quantities added up, whole packs and kitchen staples counted separately. They are estimates.",
      eyebrow: "Method",
      h1: "how we estimate cost",
      lead: "Every price you see in Pick is an estimate. This page explains where it comes from, what it includes, what it leaves out and why your receipt will never match it to the cent.",
      updated: "Price table last revised in {revised}. Page updated on {date}.",
      shortTitle: "The short version",
      short: [
        "Pick doesn't use the live prices of any supermarket. It uses its own table of typical prices in {country}, compiled by hand: {products} products, each with the pack it is sold in.",
        "Every recipe carries an estimated cost per serving.",
        "The shopping list adds up the quantities for the whole week, rounds them up to whole packs and prices each pack. That is the estimated shopping total.",
        "Kitchen staples (oil, salt, spices) are on the list but not in the total.",
        "Choosing one supermarket or another doesn't change any figure.",
        "The current table dates from {revised}. It doesn't update itself.",
      ],
      twoTitle: "Two different figures: what you eat and what you buy",
      two: [
        "The cost per serving is what the quantities in one serving of a dish are worth. It is estimated recipe by recipe, when the recipe is written. The book for {country} has {n} recipes, from {min} to {max} per serving, with an average of {avg}.",
        "The estimated shopping total is what you spend to cook the plan. A recipe needs a handful of rice, but the supermarket sells it by the bag. The shopping total counts the bag.",
        "The two figures are worked out separately and they don't match, nor should they. For one person the shopping total usually lands well above the cost of the servings, because much of each pack is left over. The more people you cook for, the more of each pack gets used and the closer the two figures come. For a large household the shopping total can even dip below the cost of the servings, because it leaves the kitchen staples out.",
      ],
      exampleTitle: "An example with this week's plan",
      example: "The plan for the week of {range} is {count} dinners: {dishes}. Here are its two figures, depending on how many people it is cooked for.",
      exampleCols: { people: "People", servings: "Cost of the servings", ticket: "Est. shopping total", staples: "Staples, separately", leftover: "Left in the kitchen" },
      exampleNote:
        "“Left in the kitchen” is the value of what remains in the packs you bought. “Staples, separately” is what it would cost to buy new every kitchen staple the plan uses. The plan itself:",
      stepsTitle: "How the shopping total is worked out, step by step",
      steps: [
        "The quantities of each ingredient are added up across every dish of the week and multiplied by the number of people. If three recipes use garlic, garlic appears once.",
        "Each quantity is converted to the unit the product is sold in. A tablespoon of rice, for example, is counted by weight.",
        "It is divided by the pack size and always rounded up. Nobody sells half a bag of rice.",
        "The number of packs is multiplied by the typical price of one pack.",
        "Products marked as kitchen staples are added up separately and left out of the total.",
      ],
      tableTitle: "What the price table looks like",
      table: "The table has one row per product: the aisle, whether it is a kitchen staple, the pack size and the typical price of that pack. A few rows, exactly as they are:",
      tableCols: { product: "Product", pack: "Pack", price: "Typical price" },
      tableSample: {
        us: ["Eggs", "Chicken Breast", "Ground Beef", "Long-Grain White Rice", "Spaghetti", "Black Beans"],
        uk: ["Eggs", "Chicken breast", "Beef mince", "Potatoes", "Chopped tomatoes", "Basmati rice"],
        au: ["Eggs", "Chicken Breast", "Beef Mince", "Milk", "Spaghetti", "Cheddar Cheese"],
      },
      staplesTitle: "What counts as a kitchen staple",
      staplesBody:
        "{staples} of the {products} products are marked as staples: things you buy now and then and that last for weeks. Among them: {names}. They are on the list so that nothing is missing, but outside the total, because adding them would inflate every week's shopping with things you are not going to buy.",
      notTitle: "What this estimate is not",
      not: [
        "It is not the prices at {store1}, {store2}, {store3} or any other chain. The table is the same whichever supermarket you choose.",
        "It is not a live price. It knows nothing about discounts, brands, other pack sizes or differences between one town and the next.",
        "It doesn't know what you already have at home. If you have rice left from last week, your receipt will be lower.",
        "It is not a promise of savings. Pick doesn't guarantee that you will spend a given amount.",
      ],
      errorTitle: "How far off it can be",
      error: [
        "We have no measurement of our own of the error, so we don't quote a percentage. The table aims to put the total in the right range, not to match the last cent.",
        "Use it to compare one plan with another and to know whether a week is going to be closer to {lo} or to {hi}. For what you will actually pay, the only figure that counts is the receipt from your own supermarket.",
      ],
      webTitle: "On the meal plans of this website",
      web: [
        "Each weekly plan on the website shows the estimated shopping total in whole packs and, under it, the cost of the servings alone.",
        "On the plans with a budget, the budget holds for both figures. If a plan doesn't fit its budget one week, it isn't published that week.",
        "The supermarket pages use the same table as every other page. The name of the chain doesn't change any price.",
      ],
      faqTitle: "Questions about the costs",
      faq: [
        { q: "Does Pick use real prices from {store1}, {store2} or {store3}?", a: "No. Pick uses its own table of typical supermarket prices in {country}, with {products} products, last revised in {revised}. It doesn't look up the prices of any chain and isn't affiliated with any of them." },
        { q: "Why doesn't my receipt match Pick's figure?", a: "Because it's an estimate. Prices at your supermarket, discounts, brands and pack sizes all vary, and Pick doesn't know what you already have at home. It tells you roughly what the shopping will come to, not the exact amount." },
        { q: "Does the weekly cost include oil and salt?", a: "No. Kitchen staples such as oil, salt and spices are on the shopping list but are added up separately. {staples} products are marked as staples." },
        { q: "Why is the shopping total for one person not half of the total for two?", a: "Because you buy whole packs. For this week's plan the estimated shopping total is {t1} for one person and {t2} for two, while the cost of the servings alone does double: {s1} and {s2}." },
        { q: "How often are the prices updated?", a: "The table is revised by hand and carries a date. The current version is from {revised}. Prices are not updated live." },
        { q: "Does the cost change if I choose a different supermarket in the app?", a: "No. The supermarket you choose doesn't change the prices. Every chain uses the same table of typical prices." },
      ],
    },

    about: {
      title: "What is Pick? What the app does and what it doesn't",
      description:
        "Pick is an iPhone app that plans the week's lunches and dinners around your budget and writes the shopping list with an estimated cost. The full fact sheet.",
      eyebrow: "App fact sheet",
      h1: "what is pick",
      lead: "Pick is an iPhone app that plans your lunches and dinners for the week around your budget and writes one shopping list with an estimated cost. This is the full fact sheet: what it does and what it doesn't.",
      updated: "Fact sheet updated on {date}.",
      factsTitle: "The basics",
      facts: [
        ["Name", "Pick"],
        ["What it is", "A weekly meal planner with a shopping list"],
        ["Platform", "iPhone, on iOS 17 or later. There is no Android version"],
        ["Price in {country}", "{yearly} a year with a 3-day free trial for new subscribers, or {weekly} a week with no trial. There is no free version"],
        ["Countries", "The United States, the United Kingdom, Australia, Spain, Germany, Italy, the Netherlands and Belgium"],
        ["Recipes in {country}", "{n} recipes in the book for {country}, in its own units"],
        ["Supermarkets", "{stores} chains to choose from in the app. The choice doesn't change the estimated prices"],
        ["Account", "None needed. There is no sign-up; the plan is stored on your iPhone"],
        ["Offline", "The plan and the recipes work without a connection"],
        ["Company", "TREMPIDO SL, Barcelona, Spain"],
        ["Contact", "{email}"],
      ],
      blocks: [
        {
          h2: "What it does",
          ul: [
            "Plans lunch, or lunch and dinner, for the days of the week you cook.",
            "Builds the week to fit the weekly budget you set.",
            "Takes into account the size of your household and how much you eat, your diet (vegetarian, vegan or pescatarian), eight allergens, the proteins you like and the appliances you have.",
            "Avoids repeating the same main ingredient in a week and mixes up the kinds of dish.",
            "Lets you swap any dish with one tap, pin dishes and mark them “not for me”.",
            "Writes one shopping list: ingredients added up, whole packs, grouped by aisle, with an estimated cost.",
            "Shows the time, the estimated cost and the macros per serving of every recipe.",
          ],
        },
        {
          h2: "What it doesn't do",
          ul: [
            "It doesn't place an order with a supermarket or send your list to one.",
            "It doesn't use the prices of any chain. Costs are estimates from typical prices in {country}.",
            "It has no cooking mode with timers.",
            "It doesn't scan your fridge or import your own recipes.",
            "It doesn't plan leftovers and has no live shared lists.",
            "It has no keto or low-carb plans.",
            "It has no Android version, and the subscription can't be shared through Family Sharing.",
            "It has no free version.",
          ],
        },
      ],
      compareTitle: "What's on the website and what's in the app",
      compareCols: { what: "What", web: "On this website", app: "In the app" },
      compare: [
        ["Weekly plans", "{plans} ready-made sample plans that change every Monday", "Your own plan, built from your budget, your diet and your household"],
        ["Recipes", "A sample of {sample} recipes, with the ingredients and the first step", "All {n} recipes, with every step"],
        ["Shopping list", "The list of each sample plan, by aisle", "The list of your plan, in whole packs, with a cost per product"],
        ["Swapping dishes", "No. The plans are fixed", "Yes, with one tap"],
        ["Estimated cost", "Yes, for each plan and each recipe", "Yes, for your week, set against your budget"],
        ["Diets and allergies", "Sample vegetarian, vegan and pescatarian plans", "Diet filters and filters for eight allergens across the whole book"],
        ["Offline", "No", "Yes, the plan and the recipes"],
        ["Price", "Nothing to pay and nothing to sign up for", "Subscription: {yearly} a year or {weekly} a week"],
      ],
      forTitle: "Who it's for",
      forYes: [
        "People who want the week decided for them and care what it costs.",
        "People who shop in person, at their usual supermarket, with a list sorted by aisle.",
        "People who don't want to create yet another account.",
      ],
      forNoTitle: "Who it isn't for",
      forNo: [
        "People who need Android.",
        "People who want the list to turn into an online order.",
        "People who want to plan with their own recipes.",
      ],
      faqTitle: "Frequently asked questions",
      faq: [
        { q: "What is Pick?", a: "Pick is an iPhone app that plans the week's lunches and dinners around your budget, your diet and your household, and writes one shopping list with an estimated cost. It is published by TREMPIDO SL, a company based in Barcelona." },
        { q: "Is Pick free?", a: "No. It's a subscription: {yearly} a year with a 3-day free trial for new subscribers, or {weekly} a week with no trial." },
        { q: "Does Pick work on Android?", a: "No. Pick is for iPhone only, on iOS 17 or later." },
        { q: "Does Pick do the shopping for me?", a: "No. Pick writes the shopping list and estimates what it will cost. You do the shopping wherever you like." },
        { q: "Does {country} have its own recipe book?", a: "Yes. The book for {country} has {n} recipes, written in its own units and costed at typical supermarket prices in {country}. Every country where Pick is available has its own book." },
        { q: "Are the photos of the dishes real?", a: "No. The dish photos are AI generated, to show what each recipe looks like." },
      ],
    },
  },

  notFound: {
    title: "This page doesn't exist",
    lead: "The link may be mistyped, or the recipe you were after may only be in the app. Everything else is one step away from here.",
  },
}
