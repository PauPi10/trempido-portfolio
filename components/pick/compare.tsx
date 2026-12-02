// "Mealime alternative": Mealime closed on 21 October 2026 (mealime.com/closing)
// and its users are looking for a replacement. This page says plainly what
// Pick does and does not replace. English editions only.

import Link from "next/link"
import { stats, stores } from "@/lib/pick/catalog"
import { planSlug } from "@/lib/pick/route"
import { SITE, abs, ed, url, type Loc } from "@/lib/pick/site"
import { planFor } from "@/lib/pick/plans"
import { AppCallout, CtaBanner, CtaBlock, PageHead, Shell, T } from "./chrome"
import { PlanStage } from "./device"
import { faqLd, JsonLd } from "./jsonld"
import { recipes } from "@/lib/pick/catalog"

export const MEALIME = {
  title: "Mealime alternative: a meal planner with a budget and a shopping list",
  h1: "a mealime alternative that knows your budget",
  description:
    "Mealime shut down in October 2026. Pick is an iPhone meal planner that builds your week around a budget, your diet and your supermarket, with a shopping list sorted by aisle. See what it replaces and what it doesn't.",
}

export function MealimePage({ loc, same }: { loc: Loc; same: Partial<Record<Loc, string>> }) {
  const t = T(loc)
  const s = stats(loc)
  const shops = stores(loc).slice(0, 5).map((x) => x.name).join(", ")
  const rows: [string, string, string][] = [
    ["Builds a weekly plan for you", "Yes: lunch, or lunch and dinner, on the days you cook", "Yes"],
    ["Shopping list from the plan", "Yes: added up across dishes, in whole packs, grouped by aisle", "Yes, grouped by aisle"],
    ["Weekly budget", "Yes: the plan is built to land under the budget you set", "No budget setting"],
    ["Estimated cost of the week", "Yes: an estimate per line and a total", "No"],
    ["Diets and allergies", "Vegetarian, vegan, pescatarian and eight allergens", "Yes, a wide range"],
    ["Account needed", "No account", "Account required"],
    ["Send the list to a grocery service", "No. The list stays in the app; you can share it as text or PDF", "Yes, with partner grocers"],
    ["Step-by-step cooking mode", "No. Each recipe shows its numbered method", "Yes"],
    ["Free version", `No. ${ed(loc).yearly} a year after a 3-day free trial, or ${ed(loc).weekly} a week`, "Yes, with a paid Pro tier"],
    ["Platforms", "iPhone (iOS 17+)", "iPhone and Android"],
  ]
  const faq = [
    {
      q: "What happened to Mealime?",
      a: "Mealime announced it was closing and shut down on 21 October 2026. Its closing notice said meal planning was moving into the Meals Hub of its parent company's supermarket apps, and that personal data would be deleted.",
    },
    {
      q: "Can I import my Mealime recipes or plans into Pick?",
      a: "No. Pick does not import recipes from other apps. It plans from its own recipe book, which has " + s.count + " dishes for " + ed(loc).country + ".",
    },
    {
      q: "Is Pick free like Mealime was?",
      a: `No. Pick is a subscription: ${ed(loc).yearly} a year with a 3-day free trial for new subscribers, or ${ed(loc).weekly} a week. You can see your whole week before paying.`,
    },
    {
      q: "What does Pick do that Mealime didn't?",
      a: "Pick plans to a weekly budget. You set what you want to spend and it builds the week to land under it, then shows an estimated cost for every line of the shopping list. The costs are estimates for your country, not the live prices of one supermarket.",
    },
  ]
  return (
    <Shell loc={loc} ct="mealime" same={same}>
      <PageHead
        crumbs={[{ name: t.crumbs.home, path: url.home(loc) }, { name: "Mealime alternative", path: "" }]}
        eyebrow="For former Mealime users"
        title={MEALIME.h1}
        lead="Mealime closed on 21 October 2026. If you miss opening an app on Sunday and having the week and the shopping list done, this is what Pick does, and what it doesn't."
        variant="stage"
        aside={<PlanStage loc={loc} plan={planFor(loc, "week")} />}
      >
        <CtaBlock loc={loc} ct="mealime-hero" />
      </PageHead>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: MEALIME.title,
            description: MEALIME.description,
            url: abs(url.compare(loc, "mealime-alternative")),
            inLanguage: ed(loc).hreflang,
            dateModified: SITE.updated,
            isPartOf: { "@id": `${SITE.origin}/#website` },
            publisher: { "@id": `${SITE.origin}/#organization` },
            // Plain Things: a nested SoftwareApplication without offers or ratings only earns a warning.
            about: { "@type": "Thing", name: "Pick meal planner", sameAs: `https://apps.apple.com/app/id${SITE.appStoreId}` },
            mentions: { "@type": "Thing", name: "Mealime", sameAs: "https://www.mealime.com" },
          },
          faqLd(faq),
        ]}
      />
      <section className="p-section">
        <div className="p-wrap p-prose pp-prose-wide">
          <h2>The short version</h2>
          <p>
            Pick is closest to Mealime in the part most people used it for: answer a few questions, get a week of meals, shop from
            one list sorted by aisle. The big difference is money. Pick asks for a weekly budget and builds the plan to stay under
            it, with an estimated cost for the week. What it does not do is send your list to a grocery delivery service, and it has
            no free tier.
          </p>

          <h2>Pick and Mealime, side by side</h2>
          <div className="pp-tablewrap">
            <table className="pp-table">
              <thead>
                <tr><th>{t.compare.feature}</th><th>Pick</th><th>Mealime (until October 2026)</th></tr>
              </thead>
              <tbody>
                {rows.map(([f, a, b]) => (
                  <tr key={f}><th scope="row">{f}</th><td>{a}</td><td>{b}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="p-fineprint">
            {t.compare.updated} The Mealime column describes the app as it was before it closed, from its public pages. Pick is not
            affiliated with Mealime or its parent company.
          </p>

          <h2>Who Pick suits</h2>
          <ul>
            <li>You want the week decided for you and you care what it costs.</li>
            <li>You shop in person at a regular supermarket ({shops} and others) and want one list in the order of the aisles.</li>
            <li>You would rather not create yet another account.</li>
          </ul>
          <h2>Who should look elsewhere</h2>
          <ul>
            <li>You need Android.</li>
            <li>You want your list sent straight to a delivery or pickup order.</li>
            <li>You want to keep and plan from your own saved recipes.</li>
          </ul>

          <AppCallout loc={loc} ct="mealime" title="See a week before you decide" body={`This week's sample plan uses the same ${s.count} recipes the app plans from. Have a look, then try Pick free for 3 days.`} />
          <p>
            <Link href={url.plan(loc, planSlug(loc, "week"))}>This week&apos;s meal plan</Link> ·{" "}
            <Link href={url.plan(loc, planSlug(loc, "budget"))}>Budget meal plan</Link> ·{" "}
            <Link href={url.section(loc, "recipes")}>A taste of the {s.count} recipes</Link>
          </p>

          <h2>Questions</h2>
          <div className="p-faq">
            {faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <CtaBanner loc={loc} ct="mealime" dishes={recipes(loc).slice(0, 3).map((r) => r.id)} />
    </Shell>
  )
}
