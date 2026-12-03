// The landing of an edition. Everything on it is computed from that
// country's recipe book: the week on the phone, the stats, the costs.

import Link from "next/link"
import { TOTAL_RECIPES, recipe, recipes, stats, stores } from "@/lib/pick/catalog"
import { hubs } from "@/lib/pick/hubs"
import { fill } from "@/lib/pick/i18n"
import { pagesOf } from "@/lib/pick/i18n/pages"
import { BUDGETS, buildPlan, planFor, type Plan } from "@/lib/pick/plans"
import { planSlug } from "@/lib/pick/route"
import { SITE, abs, appStore, dishImg, ed, url, type Loc } from "@/lib/pick/site"
import { AppStoreButton, CtaBanner, CtaBlock, HubLinks, QrCard, Shell, T } from "./chrome"
import { Phone, PlanScreen, Ticket } from "./device"
import { EXTRA } from "@/lib/pick/i18n/extra"
import { IconArrow, IconBudget, IconCart, IconCheck, IconFlame, IconLeaf, IconLock, IconPan, IconPlan, IconStore, IconSwap } from "./icons"
import { faqLd, JsonLd } from "./jsonld"
import { Reveal } from "./reveal"
import { DayCards, dishHref } from "./week"

/** A yearly price as a per-week figure, in the edition's own format. */
const perWeek = (loc: Loc) => {
  const n = Number(ed(loc).yearly.replace(/[^0-9.,]/g, "").replace(",", ".")) / 52
  return ed(loc).money(Math.round(n * 100) / 100)
}
const amount = (s: string) => Number(s.replace(/[^0-9.,]/g, "").replace(",", "."))

/**
 * The dishes on the hero are chosen by hand: the first thing a visitor sees has
 * to look delicious, and a random pick from the book often is not. `week` goes
 * on the phone (first one is "today"), `plates` float around it, `takeaway` is
 * the delivery-style dish of the problem section. Editions without an entry
 * fall back to a generated week.
 */
const HERO: Partial<Record<Loc, { week: string[]; plates: string[]; takeaway: string }>> = {
  us: {
    week: ["cobb-salad", "spaghetti-and-meatballs", "ground-beef-tacos", "baked-mac-and-cheese", "bbq-chicken-thighs"],
    plates: ["fish-tacos", "baked-lemon-salmon", "buffalo-wings"],
    takeaway: "classic-cheeseburger",
  },
  uk: {
    week: ["fish-and-chips", "sausage-and-mash-with-onion-gravy", "chicken-tikka-masala-rice", "jacket-potato-with-beans-and-cheese", "spaghetti-bolognese"],
    plates: ["roast-beef-and-yorkshire-puddings", "steak-pie", "peri-peri-chicken-traybake"],
    takeaway: "slow-cooker-doner-kebab",
  },
  // Same book as the US: the dishes an Australian table knows best.
  au: {
    week: ["shrimp-skewers", "chicken-parmesan", "spaghetti-with-meat-sauce", "fish-and-chips", "shepherds-pie"],
    plates: ["simple-roast-chicken", "salmon-salad", "steak-salad"],
    takeaway: "pepperoni-pizza",
  },
  es: {
    week: ["poke-de-salmon", "pizza-margarita", "panzanella", "huevos-rotos-con-patatas", "tortilla-de-patatas"],
    plates: ["paella-valenciana", "ensalada-cesar-con-pollo", "tacos-de-pollo"],
    takeaway: "hamburguesa-casera",
  },
  de: {
    week: ["doener-teller-mit-haehnchen-reis-und-salat", "flammkuchen-elsaesser-art", "kaesespaetzle", "schnitzel-wiener-art-mit-pommes", "kuerbissuppe-mit-kokosmilch-und-ingwer"],
    plates: ["obazda-mit-brezeln-und-radieschen", "spaghetti-bolognese", "bratkartoffeln-mit-spiegelei"],
    takeaway: "pizza-salami",
  },
  it: {
    week: ["caprese-con-pane", "spaghetti-alla-carbonara", "parmigiana-di-melanzane", "trofie-al-pesto-con-patate-e-fagiolini", "pollo-al-forno-con-patate"],
    plates: ["pizza-crudo-e-rucola", "spaghetti-alle-vongole", "lasagne-alla-bolognese"],
    takeaway: "hamburger-con-cheddar-e-bacon",
  },
  "be-fr": {
    week: ["mosselen-met-friet", "pizza-margherita", "witloof-met-hesp-en-kaassaus", "spaghetti-bolognaise", "salade-met-warme-geitenkaas-honing-en-spekjes"],
    plates: ["stoverij-met-frietjes", "vol-au-vent", "pokebowl-met-zalm"],
    takeaway: "frituurburger-met-friet",
  },
  nl: {
    week: ["pokebowl-met-zalm", "stamppot-boerenkool-met-rookworst", "nasi-goreng", "pannenkoeken-met-spek-en-stroop", "hachee-met-rode-kool-en-gekookte-aardappelen"],
    plates: ["kipsate-met-pindasaus-rijst-en-atjar", "uitsmijter-met-rosbief-en-kaas", "zalm-uit-de-oven-met-broccoli-en-krieltjes"],
    takeaway: "kapsalon",
  },
  be: {
    week: ["mosselen-met-friet", "witloof-met-hesp-en-kaassaus", "balletjes-in-tomatensaus-met-puree", "vol-au-vent", "stoemp-met-wortelen-en-braadworst"],
    plates: ["stoverij-met-frietjes", "tomaat-garnaal-met-sla-en-brood", "gentse-waterzooi-met-kip"],
    takeaway: "frituurburger-met-friet",
  },
}

function heroPlan(loc: Loc, budget: number): Plan {
  const list = (HERO[loc]?.week ?? []).map((id) => recipe(loc, id)).filter((r): r is NonNullable<typeof r> => !!r)
  if (list.length < 5) return buildPlan(loc, "hero", { people: 2, nights: 5, budget })
  const people = 2
  const total = Math.round(list.reduce((a, r) => a + r.price, 0) * people * 100) / 100
  return {
    meals: list.map((r, day) => ({ day, slot: "dinner" as const, recipe: r })),
    people,
    nights: list.length,
    both: false,
    total,
    perServing: Math.round((total / (list.length * people)) * 100) / 100,
    budget,
    avg: {
      kcal: Math.round(list.reduce((a, r) => a + r.kcal, 0) / list.length),
      protein: Math.round(list.reduce((a, r) => a + r.protein, 0) / list.length),
      minutes: Math.round(list.reduce((a, r) => a + r.minutes, 0) / list.length),
    },
  }
}

export function homeFaq(loc: Loc) {
  const t = T(loc)
  const s = stats(loc)
  const v = {
    yearly: ed(loc).yearly,
    weekly: ed(loc).weekly,
    country: ed(loc).country,
    n: s.count,
    total: Math.floor(TOTAL_RECIPES / 100) * 100,
    stores: stores(loc).map((x) => x.name).join(", "),
  }
  return t.faq.map((f) => ({ q: fill(f.q, v), a: fill(f.a, v) }))
}

export function homeLd(loc: Loc) {
  const t = T(loc)
  const s = stats(loc)
  const v = { n: s.count, country: ed(loc).country }
  // One graph for every edition: the same Organization, WebSite and app ids,
  // so nine homes describe one entity instead of nine lookalikes.
  const org = `${SITE.origin}/#organization`
  const offer = (name: string, price: string, unit: "ANN" | "WEE") => ({
    "@type": "Offer",
    name,
    price: amount(price),
    priceCurrency: ed(loc).currency,
    category: "subscription",
    availability: "https://schema.org/InStock",
    url: appStore(loc, `${loc}-schema`),
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: amount(price),
      priceCurrency: ed(loc).currency,
      billingDuration: 1,
      unitCode: unit,
    },
  })
  return [
    {
      "@context": "https://schema.org",
      "@type": "MobileApplication",
      "@id": `${SITE.origin}/#app`,
      name: "Pick",
      // Every way people type the brand: "Pick" alone is a common word, so the
      // variants that carry the category matter for brand searches.
      alternateName: ["Pick app", "Pick Planner", "Pick meal planner", "Pick menú semanal", "Pick - Menú Semanal y Compra", "Pick - Meal Planner & Recipes"],
      description: fill(t.home.description, v),
      url: abs(url.home(loc)),
      image: abs("/images/pick/logo.png"),
      operatingSystem: "iOS 17.0 or later",
      availableOnDevice: "iPhone",
      applicationCategory: "LifestyleApplication",
      applicationSubCategory: "Meal planner",
      inLanguage: ed(loc).hreflang,
      countriesSupported: "US, GB, AU, ES, DE, IT, NL, BE",
      isAccessibleForFree: false,
      downloadUrl: appStore(loc, `${loc}-schema`),
      installUrl: appStore(loc, `${loc}-schema`),
      publisher: { "@id": org },
      // No aggregateRating on purpose: the app has no ratings worth quoting yet.
      offers: [offer(t.home.yearlyName, ed(loc).yearly, "ANN"), offer(t.home.weeklyName, ed(loc).weekly, "WEE")],
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": org,
      name: "Pick",
      legalName: SITE.company.name,
      taxID: SITE.company.taxId,
      url: SITE.origin,
      logo: abs("/images/pick/logo.png"),
      email: SITE.supportEmail,
      address: { "@type": "PostalAddress", addressLocality: "Barcelona", addressCountry: "ES" },
      contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: SITE.supportEmail, url: abs("/support") },
      sameAs: [`https://apps.apple.com/app/id${SITE.appStoreId}`],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${SITE.origin}/#website`,
      name: "Pick",
      alternateName: ["Pick app", "Pick Planner", "Pick meal planner", "Pick menú semanal", "pickplanner.com"],
      url: SITE.origin,
      inLanguage: ed(loc).hreflang,
      publisher: { "@id": org },
    },
    faqLd(homeFaq(loc)),
  ]
}

export function HomePage({ loc, same }: { loc: Loc; same: Partial<Record<Loc, string>> }) {
  const t = T(loc)
  const x = EXTRA[ed(loc).lang]
  const s = stats(loc)
  const v = { n: s.count, country: ed(loc).country }
  const budget = BUDGETS[loc].mid
  const shops = stores(loc)
  // The phone shows a week that fits the budget; the section below shows this week's real plan.
  const phonePlan = heroPlan(loc, budget)
  // Three more plates around the phone: good-looking dishes that are not already on its screen.
  const onPhone = new Set(phonePlan.meals.map((m) => m.recipe.id))
  const plates = [...(HERO[loc]?.plates ?? []), ...recipes(loc).map((r) => r.id)].filter((id) => recipe(loc, id) && !onPhone.has(id)).slice(0, 3)
  const week = planFor(loc, "week")
  const all = recipes(loc)
  const wall = all.filter((_, i) => i % Math.ceil(all.length / 20) === 0).slice(0, 20)
  const allHubs = hubs(loc)
  const hub = (k: string) => allHubs.find((h) => h.key === k)
  const featured = ["under-30", "cheap", "vegetarian", "quick", "high-protein", "family", "lunch", "low-calorie"]
    .map(hub)
    .filter((h): h is NonNullable<typeof h> => !!h)
  const faq = homeFaq(loc)
  const vibes: [string, string][] = [
    ["quick", "speedy"], ["high-protein", "protein"], ["healthy", "healthy"], ["family", "family"], ["low-calorie", "lowcal"], ["fast-food", "fastfood"],
  ]
  const steps = [
    { k: t.home.how1k, t: t.home.how1t, b: t.home.how1b, img: "trolley-0" },
    { k: t.home.how2k, t: t.home.how2t, b: t.home.how2b, img: "trolley-3" },
    { k: t.home.how3k, t: t.home.how3t, b: t.home.how3b, img: "trolley-5" },
  ]
  const priceFeats = [t.home.pf1, t.home.pf2, t.home.pf3, t.home.pf4]
  const art = (n: string) => `/images/pick/art/${n}.webp`

  return (
    <Shell loc={loc} ct="home" same={same} footerHubs={featured.slice(0, 4)}>
      <JsonLd data={homeLd(loc)} />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="h-hero">
        <div className="p-wrap h-hero__grid">
          <div className="h-hero__copy">
            <span className="h-pill"><i /> {t.home.eyebrow}</span>
            <h1 className="h-title">
              {t.home.h1a} <span>{t.home.h1b}</span>
            </h1>
            <p className="h-lead">{t.home.lead}</p>
            <CtaBlock loc={loc} ct="home-hero" />
            <ul className="h-trust">
              <li><IconCheck size={15} /> {t.home.trust1}</li>
              <li><IconCheck size={15} /> {fill(t.home.trust2, v)}</li>
              <li><IconCheck size={15} /> {fill(t.home.trust3, { n: shops.length })}</li>
            </ul>
            <QrCard loc={loc} />
          </div>

          <div className="hs" aria-hidden="true">
            <span className="hs__blob" />
            <span className="hs__plate hs__plate--a"><img src={dishImg(plates[0], 640)} alt="" width={260} height={260} /></span>
            <span className="hs__plate hs__plate--b"><img src={dishImg(plates[1], 640)} alt="" width={200} height={200} /></span>
            <span className="hs__plate hs__plate--c"><img src={dishImg(plates[2], 320)} alt="" width={150} height={150} /></span>
            <Phone className="hs__phone">
              <PlanScreen loc={loc} plan={phonePlan} budget={budget} store={shops[0]} />
            </Phone>
            <Ticket loc={loc} plan={phonePlan} className="hs__ticket" limit={5} />
            <span className="hs__sticker"><IconCheck size={16} /> {x.heroTag}</span>
          </div>
        </div>
      </section>

      {/* ── A strip of the recipe book, straight away ────────── */}
      <div className="h-strip" aria-label={fill(t.home.booksTitle, v)}>
        <div className="h-strip__track">
          {[...wall, ...wall].map((d, i) => (
            <Link key={`${d.id}-${i}`} href={dishHref(loc, d.id)} tabIndex={i >= wall.length ? -1 : 0} aria-hidden={i >= wall.length}>
              <img src={dishImg(d.id, 320)} alt={i < wall.length ? d.name : ""} width={320} height={320} loading={i < 8 ? "eager" : "lazy"} />
              <span><strong>{d.name}</strong><em>{ed(loc).money(d.price)}</em></span>
            </Link>
          ))}
        </div>
      </div>

      {/* ── Numbers from the recipe book itself ──────────────── */}
      <section className="h-numbers">
        <div className="p-wrap">
          <ul>
            <li><strong>{s.count}</strong><span>{t.home.statRecipes}</span></li>
            <li><strong>{s.under30}</strong><span>{t.home.statFast}</span></li>
            <li><strong>{ed(loc).money(s.avgPrice)}</strong><span>{t.home.statAvg}</span></li>
            <li><strong>{shops.length}</strong><span>{t.home.statStores}</span></li>
          </ul>
        </div>
      </section>

      {/* ── The problem ──────────────────────────────────────── */}
      <section className="h-problem">
        <div className="p-wrap h-problem__grid">
          <Reveal>
            <span className="h-eyebrow">{t.home.problemEyebrow}</span>
            <h2 className="h-h2">{t.home.problemTitle}</h2>
            <p className="h-lead">{t.home.problemBody}</p>
          </Reveal>
          <Reveal delay={0.1} className="h-problem__art">
            <span className="hs__plate hs__plate--solo"><img src={dishImg(HERO[loc]?.takeaway ?? plates[0], 640)} alt="" width={380} height={380} loading="lazy" /></span>
          </Reveal>
        </div>
      </section>

      {/* ── How it works: the trolley fills up ───────────────── */}
      <section className="h-how" id="how">
        <div className="p-wrap">
          <Reveal className="h-head">
            <span className="h-eyebrow">{t.home.howEyebrow}</span>
            <h2 className="h-h2">{t.home.howTitle}</h2>
          </Reveal>
          <ol className="h-steps">
            {steps.map((st, i) => (
              <Reveal as="li" className="h-stepcard" key={st.t} delay={i * 0.08}>
                <span className="h-stepcard__n">{i + 1}</span>
                <img src={art(st.img)} alt="" width={260} height={266} loading="lazy" />
                <em>{st.k}</em>
                <h3>{st.t}</h3>
                <p>{st.b}</p>
              </Reveal>
            ))}
          </ol>
          <CtaBlock loc={loc} ct="home-how" center />
        </div>
      </section>

      {/* ── What you get: bento ──────────────────────────────── */}
      <section className="h-bento" id="features">
        <div className="p-wrap">
          <Reveal className="h-head">
            <span className="h-eyebrow">{t.home.featEyebrow}</span>
            <h2 className="h-h2">{t.home.featTitle}</h2>
            <p className="h-lead">{t.home.featLead}</p>
          </Reveal>
          <div className="h-bento__grid">
            <Reveal className="b b--budget">
              <div>
                <h3>{t.home.f1t}</h3>
                <p>{t.home.f1b}</p>
              </div>
              <div className="b-ring" style={{ ["--pct" as string]: Math.min(100, Math.round((phonePlan.total / budget) * 100)) }}>
                <strong>{ed(loc).money(phonePlan.total)}</strong>
                <span>{fill(x.of, { price: ed(loc).money(budget).replace(/[.,]00/, "") })}</span>
              </div>
            </Reveal>
            <Reveal className="b b--ticket" delay={0.06}>
              <div>
                <h3>{t.home.f2t}</h3>
                <p>{t.home.f2b}</p>
              </div>
              <Ticket loc={loc} plan={phonePlan} limit={4} />
            </Reveal>
            <Reveal className="b b--vibes" delay={0.1}>
              <h3>{x.mood}</h3>
              <ul>
                {vibes.map(([key, icon]) => {
                  const h = hub(key)
                  if (!h) return null
                  return (
                    <li key={key}>
                      <Link href={url.idea(loc, h.slug)}>
                        <img src={art(`icon-vibe-${icon}`)} alt="" width={64} height={64} loading="lazy" />
                        <span>{t.labels.vibes[({ quick: "Speedy Meals", "high-protein": "Protein Packed", healthy: "Healthy Comfort", family: "Family Favs", "low-calorie": "Low Calorie", "fast-food": "Fast Food" } as const)[key as "quick"]]}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </Reveal>
            <Reveal className="b b--country">
              <h3>{t.home.f3t}</h3>
              <p>{t.home.f3b}</p>
              <div className="b-dishes">
                {wall.slice(2, 6).map((d) => (
                  <img key={d.id} src={dishImg(d.id, 320)} alt="" width={120} height={120} loading="lazy" />
                ))}
              </div>
            </Reveal>
            <Reveal className="b b--diet" delay={0.06}>
              <h3>{t.home.f6t}</h3>
              <p>{t.home.f6b}</p>
              <div className="b-icons">
                {["diet-vegetarian", "diet-vegan", "diet-pescatarian", "al-gluten", "al-dairy", "al-egg", "al-nuts", "al-fish"].map((n) => (
                  <img key={n} src={art(`icon-${n}`)} alt="" width={44} height={44} loading="lazy" />
                ))}
              </div>
            </Reveal>
            <Reveal className="b b--mini" delay={0.1}>
              <span className="b-emoji"><IconSwap size={24} /></span>
              <h3>{t.home.f5t}</h3>
              <p>{t.home.f5b}</p>
            </Reveal>
            <Reveal className="b b--mini b--mini2">
              <span className="b-emoji"><IconPlan size={24} /></span>
              <h3>{t.home.f4t}</h3>
              <p>{t.home.f4b}</p>
            </Reveal>
            <Reveal className="b b--mini b--mini3" delay={0.06}>
              <span className="b-emoji"><IconFlame size={24} /></span>
              <h3>{t.home.f7t}</h3>
              <p>{t.home.f7b}</p>
            </Reveal>
            <Reveal className="b b--mini b--mini4" delay={0.1}>
              <span className="b-emoji"><IconLock size={24} /></span>
              <h3>{t.home.f8t}</h3>
              <p>{t.home.f8b}</p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── This week's real plan ────────────────────────────── */}
      <section className="h-week" id="week">
        <div className="p-wrap">
          <div className="h-week__head">
            <Reveal className="h-head">
              <span className="h-eyebrow h-eyebrow--light">{t.home.weekEyebrow}</span>
              <h2 className="h-h2">{t.home.weekTitle}</h2>
              <p className="h-lead">{t.home.weekLead}</p>
            </Reveal>
            <div className="h-week__total">
              <span>{pagesOf(loc) && week.ticket ? pagesOf(loc)!.plan.ticketHead : t.plans.total}</span>
              <strong>{ed(loc).money((pagesOf(loc) ? week.ticket?.total : undefined) ?? week.total)}</strong>
              <em>{ed(loc).money(week.perServing)} {t.plans.perServing}</em>
            </div>
          </div>
          <DayCards loc={loc} plan={week} />
          <p className="h-week__cta">
            <Link href={url.plan(loc, planSlug(loc, "week"))} className="p-btn h-btn--cream">
              {t.home.weekCta} <IconArrow size={18} />
            </Link>
          </p>
        </div>
      </section>

      {/* ── Supermarkets ─────────────────────────────────────── */}
      <section className="h-stores" id="stores">
        <div className="p-wrap">
          <Reveal className="h-head h-head--center">
            <span className="h-eyebrow">{t.home.storesEyebrow}</span>
            <h2 className="h-h2">{t.home.storesTitle}</h2>
            <p className="h-lead">{t.home.storesLead}</p>
          </Reveal>
          <ul className="h-shopgrid">
            {shops.map((sh) => (
              <li key={sh.slug}>
                <Link href={url.plan(loc, sh.slug)}>
                  <img src={`/images/pick/stores/${sh.logo}.webp`} alt="" width={56} height={56} loading="lazy" />
                  <span>{sh.name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="p-fineprint h-center">{fill(t.home.storesNote, v)}</p>
        </div>
      </section>

      {/* ── The recipe book ──────────────────────────────────── */}
      <section className="h-book">
        <div className="p-wrap h-book__grid">
          <Reveal>
            <span className="h-eyebrow">{t.home.booksEyebrow}</span>
            <h2 className="h-h2">{fill(t.home.booksTitle, v)}</h2>
            <p className="h-lead">{t.home.booksLead}</p>
            <HubLinks loc={loc} hubs={featured} />
            <p style={{ marginTop: 26 }}>
              <Link href={url.section(loc, "recipes")} className="p-btn p-btn--ghost">
                {fill(t.home.booksCta, v)} <IconArrow size={18} />
              </Link>
            </p>
          </Reveal>
          <div className="h-mosaic" aria-hidden="true">
            {wall.slice(6, 15).map((d) => (
              <img key={d.id} src={dishImg(d.id, 320)} alt="" width={320} height={320} loading="lazy" />
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing: how the trial works ─────────────────────── */}
      <section className="h-price" id="pricing">
        <div className="p-wrap">
          <Reveal className="h-head h-head--center">
            <span className="h-eyebrow">{t.home.priceEyebrow}</span>
            <h2 className="h-h2">{t.home.priceTitle}</h2>
            <p className="h-lead">{t.home.priceLead}</p>
          </Reveal>
          <div className="h-price__grid">
            <ol className="h-timeline">
              {x.tl.map(([day, body], i) => (
                <li key={day}>
                  <span className="h-timeline__dot">{i === 1 ? <img src={art("bell")} alt="" width={34} height={34} loading="lazy" /> : i + 1}</span>
                  <strong>{day}</strong>
                  <p>{fill(body, { yearly: ed(loc).yearly })}</p>
                </li>
              ))}
            </ol>
            <div className="h-plans">
              <div className="h-plan h-plan--best">
                <span className="h-plan__flag">{t.home.yearlyFlag}</span>
                <div className="h-plan__name">{t.home.yearlyName}</div>
                <div className="h-plan__amount">{ed(loc).yearly} <small>{t.home.perYear}</small></div>
                <div className="h-plan__badge">{fill(t.home.yearlyBadge, { price: perWeek(loc) })}</div>
                <ul>{priceFeats.map((f) => <li key={f}><IconCheck size={17} /> {f}</li>)}</ul>
                <AppStoreButton loc={loc} ct="home-pricing" label={t.cta.primary} />
                <p className="h-plan__sub">{fill(t.home.yearlySub, { yearly: ed(loc).yearly })}</p>
              </div>
              <div className="h-plan">
                <div className="h-plan__name">{t.home.weeklyName}</div>
                <div className="h-plan__amount">{ed(loc).weekly} <small>{t.home.perWeek}</small></div>
                <p className="h-plan__sub">{t.home.weeklySub}</p>
              </div>
            </div>
          </div>
          <p className="p-fineprint h-center">{t.home.priceNote} {fill(t.home.priceFine, v)}</p>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section className="h-faq" id="faq">
        <div className="p-wrap h-faq__grid">
          <Reveal className="h-head">
            <span className="h-eyebrow">{t.home.faqEyebrow}</span>
            <h2 className="h-h2">{t.home.faqTitle}</h2>
            <img className="h-faq__art" src={art("cart-food")} alt="" width={300} height={300} loading="lazy" />
          </Reveal>
          <div className="p-faq h-faq__list">
            {faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner loc={loc} ct="home" dishes={week.meals.slice(0, 3).map((m) => m.recipe.id)} />
    </Shell>
  )
}

export { IconPan }
