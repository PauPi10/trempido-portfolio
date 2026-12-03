// Everything every Pick page shares: nav, footer, country switcher, the
// App Store button (with its campaign token), page headers and the cards.

import Link from "next/link"
import { clock, isPublic, type Recipe } from "@/lib/pick/catalog"
import { EXTRA } from "@/lib/pick/i18n/extra"
import type { Hub } from "@/lib/pick/hubs"
import { dict, fill, type Dict } from "@/lib/pick/i18n"
import { factUrl, pagesOf } from "@/lib/pick/i18n/pages"
import { EDITIONS, LOCS, SITE, appStore, dishImg, ed, langOf, storeLogo, url, type Loc } from "@/lib/pick/site"
import { IconApple, IconArrow, IconClock, IconLock, IconTag } from "./icons"
import { breadcrumbLd, JsonLd } from "./jsonld"
import { StickyCta } from "./sticky"

export const T = (loc: Loc): Dict => dict(langOf(loc))

/** The real app icon (chef hat on green, from the iOS asset catalog). */
export function PickMark({ size = 30 }: { size?: number }) {
  return (
    <img
      src="/images/pick/logo.webp"
      alt=""
      width={size}
      height={size}
      style={{ borderRadius: Math.round(size * 0.28), display: "block" }}
      aria-hidden="true"
    />
  )
}

/**
 * The download button. `ct` names the page type in App Store Connect's
 * campaign report, so every template shows its own installs and trials.
 */
export function AppStoreButton({
  loc,
  ct,
  className = "p-btn p-btn--primary",
  label,
}: {
  loc: Loc
  ct: string
  className?: string
  label?: string
}) {
  return (
    <a className={className} href={appStore(loc, `${loc}-${ct}`)} target="_blank" rel="noopener" data-cta={ct}>
      <IconApple size={17} />
      {label ?? T(loc).nav.get}
    </a>
  )
}

/** Button + the honest line under it: trial length, price, cancel. */
export function CtaBlock({ loc, ct, center = false }: { loc: Loc; ct: string; center?: boolean }) {
  const t = T(loc)
  return (
    <div className={`pp-cta ${center ? "pp-cta--center" : ""}`}>
      <AppStoreButton loc={loc} ct={ct} label={t.cta.primary} />
      <p className="pp-cta__under">{fill(t.cta.under, { yearly: ed(loc).yearly })}</p>
    </div>
  )
}

/** Desktop only: a QR that opens the App Store on the phone in your pocket. */
export function QrCard({ loc }: { loc: Loc }) {
  const t = T(loc)
  return (
    <aside className="pp-qr" aria-label={t.cta.qrTitle}>
      <img src={`/images/pick/qr/${ed(loc).storefront}.png`} alt="" width={96} height={96} loading="lazy" />
      <div>
        <strong>{t.cta.qrTitle}</strong>
        <span>{t.cta.iphoneOnly}</span>
      </div>
    </aside>
  )
}

/** Country switcher. `same` maps each edition to this page's URL there, when it exists. */
export function EditionSwitch({ loc, same }: { loc: Loc; same?: Partial<Record<Loc, string>> }) {
  const t = T(loc)
  return (
    <details className="pp-ed">
      <summary aria-label={t.nav.edition}>
        <span aria-hidden="true">{ed(loc).flag}</span>
        <span className="pp-ed__code">{loc === "be-fr" ? "BE·FR" : loc.toUpperCase()}</span>
      </summary>
      <ul className="pp-ed__panel">
        {LOCS.map((l) => (
          <li key={l}>
            <Link
              href={same?.[l] ?? url.home(l)}
              hrefLang={EDITIONS[l].hreflang}
              lang={EDITIONS[l].lang}
              aria-current={l === loc ? "true" : undefined}
            >
              <span aria-hidden="true">{EDITIONS[l].flag}</span> {EDITIONS[l].label}
              {l === "be" && " (NL)"}
              {l === "be-fr" && " (FR)"}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  )
}

export function PickNav({ loc, same, ct = "nav" }: { loc: Loc; same?: Partial<Record<Loc, string>>; ct?: string }) {
  const t = T(loc)
  const home = url.home(loc)
  const links = [
    { href: url.section(loc, "plans"), label: t.nav.plans },
    { href: url.section(loc, "recipes"), label: t.nav.recipes },
    { href: url.section(loc, "ideas"), label: t.nav.ideas },
    { href: `${home}#pricing`, label: t.nav.pricing },
    { href: `${home}#faq`, label: t.nav.faq },
  ]
  return (
    <nav className="p-nav">
      <div className="p-wrap p-nav__inner">
        <Link href={home} className="p-nav__logo">
          <PickMark />
          <span>pick</span>
        </Link>
        <div className="p-nav__links">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>{l.label}</Link>
          ))}
        </div>
        <div className="p-nav__right">
          <EditionSwitch loc={loc} same={same} />
          <AppStoreButton loc={loc} ct={ct} />
          {/* Menu for narrow screens: <details> keeps it working without JS. */}
          <details className="p-mobmenu">
            <summary aria-label={t.nav.menu}>
              <span /><span /><span />
            </summary>
            <div className="p-mobmenu__panel">
              {links.map((l) => (
                <Link key={l.href} href={l.href}>{l.label}</Link>
              ))}
            </div>
          </details>
        </div>
      </div>
    </nav>
  )
}

export function PickFooter({ loc, hubs = [] }: { loc: Loc; hubs?: Hub[] }) {
  const t = T(loc)
  const home = url.home(loc)
  const facts = pagesOf(loc)?.facts
  return (
    <footer className="p-footer">
      <div className="p-wrap">
        <div className="p-footer__cols">
          <div>
            <Link href={home} className="p-footer__logo">
              <PickMark />
              <span>pick</span>
            </Link>
            <p style={{ marginTop: 14, maxWidth: "32ch", fontSize: "0.95rem" }}>{t.footer.tagline}</p>
            <AppStoreButton loc={loc} ct="footer" className="p-btn p-btn--primary p-btn--sm" />
          </div>
          <div>
            <p className="p-footer__h">{t.footer.product}</p>
            <ul>
              <li><Link href={`${home}#how`}>{t.nav.how}</Link></li>
              {/* Editions with fact pages link to them; the others link to the pricing section of the home. */}
              {facts ? (
                <>
                  <li><Link href={factUrl(loc, "about")}>{facts.nav.about}</Link></li>
                  <li><Link href={factUrl(loc, "pricing")}>{facts.nav.pricing}</Link></li>
                  <li><Link href={factUrl(loc, "cost")}>{facts.nav.cost}</Link></li>
                </>
              ) : (
                <li><Link href={`${home}#pricing`}>{t.nav.pricing}</Link></li>
              )}
              <li><Link href={`${home}#faq`}>{t.nav.faq}</Link></li>
              <li><Link href={url.section(loc, "plans")}>{t.nav.plans}</Link></li>
            </ul>
          </div>
          <div>
            <p className="p-footer__h">{t.footer.explore}</p>
            <ul>
              <li><Link href={url.section(loc, "recipes")}>{t.nav.recipes}</Link></li>
              <li><Link href={url.section(loc, "ideas")}>{t.nav.ideas}</Link></li>
              {hubs.slice(0, 4).map((h) => (
                <li key={h.key}><Link href={url.idea(loc, h.slug)}>{h.title}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="p-footer__h">{t.footer.legal}</p>
            <ul>
              <li><Link href={url.legal(loc, "privacy")}>{t.footer.privacy}</Link></li>
              <li><Link href={url.legal(loc, "terms")}>{t.footer.terms}</Link></li>
              <li><Link href={url.legal(loc, "legal")}>{t.footer.legalNotice}</Link></li>
              <li><Link href={url.legal(loc, "support")}>{t.footer.support}</Link></li>
            </ul>
          </div>
        </div>
        <nav className="pp-editions" aria-label={t.home.editionsTitle}>
          <span>{t.home.editionsTitle}</span>
          {LOCS.filter((l) => l !== loc).map((l) => (
            <Link key={l} href={url.home(l)} hrefLang={EDITIONS[l].hreflang} lang={EDITIONS[l].lang}>
              {EDITIONS[l].label}{l === "be" ? " (NL)" : l === "be-fr" ? " (FR)" : ""}
            </Link>
          ))}
        </nav>
        <p className="p-fineprint" style={{ marginTop: 18 }}>{t.footer.disclaimer}</p>
        <div className="p-footer__bottom">
          <span>© 2026 Pick · {SITE.company.name}</span>
          <span>{t.footer.rights}</span>
        </div>
      </div>
    </footer>
  )
}

/** Nav + sticky CTA + footer around a page. */
export function Shell({
  loc,
  ct,
  same,
  footerHubs,
  children,
}: {
  loc: Loc
  /** Campaign token of this page type. */
  ct: string
  same?: Partial<Record<Loc, string>>
  footerHubs?: Hub[]
  children: React.ReactNode
}) {
  const t = T(loc)
  return (
    <>
      <PickNav loc={loc} same={same} ct={`${ct}-nav`} />
      <main>{children}</main>
      <PickFooter loc={loc} hubs={footerHubs} />
      <StickyCta href={appStore(loc, `${loc}-${ct}-sticky`)} title={t.cta.sticky} button={t.cta.stickyBtn} />
    </>
  )
}

export type Crumb = { name: string; path: string }

export function PageHead({
  crumbs,
  eyebrow,
  title,
  lead,
  children,
  aside,
  variant,
}: {
  crumbs: Crumb[]
  eyebrow?: string
  title: string
  lead?: string
  /** Extra content under the lead (a CTA, facts). */
  children?: React.ReactNode
  /** A visual on the right of the title (the phone, a photo). */
  aside?: React.ReactNode
  variant?: string
}) {
  return (
    <header className={`p-pagehead ${aside ? "p-pagehead--split" : ""} ${variant ? `p-pagehead--${variant}` : ""}`}>
      <JsonLd data={breadcrumbLd(crumbs)} />
      <div className="p-wrap p-pagehead__grid">
        <div className="p-pagehead__copy">
          <nav className="p-crumb" aria-label="Breadcrumb">
            {crumbs.map((c, i) => (
              <span key={c.name + i} className="p-crumb__item">
                {i > 0 && <span aria-hidden="true">/</span>}
                {c.path ? <Link href={c.path}>{c.name}</Link> : <span aria-current="page">{c.name}</span>}
              </span>
            ))}
          </nav>
          {eyebrow && <span className="p-eyebrow">{eyebrow}</span>}
          <h1 className="p-display p-display--page">{title}</h1>
          {lead && <p className="p-lead">{lead}</p>}
          {children}
        </div>
        {aside && <div className="p-pagehead__aside">{aside}</div>}
      </div>
    </header>
  )
}

export function SectionHead({ eyebrow, title, lead, center = false }: { eyebrow?: string; title: string; lead?: string; center?: boolean }) {
  return (
    <div className={`p-shead ${center ? "p-shead--center" : ""}`}>
      {eyebrow && <span className="p-eyebrow">{eyebrow}</span>}
      <h2 className="p-h2">{title}</h2>
      {lead && <p className="p-lead">{lead}</p>}
    </div>
  )
}

/** A dish card. Only the sample has a page; the rest is a card that says where the recipe is. */
export function RecipeCard({ loc, recipe, priority = false }: { loc: Loc; recipe: Recipe; priority?: boolean }) {
  const t = T(loc)
  const open = isPublic(loc, recipe.id)
  const inner = (
    <>
      <img
        src={dishImg(recipe.id, 320)}
        srcSet={`${dishImg(recipe.id, 320)} 320w, ${dishImg(recipe.id, 640)} 640w`}
        sizes="(max-width: 640px) 46vw, 260px"
        alt={recipe.name}
        width={320}
        height={320}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
      />
      {!open && <span className="p-rcard__lock"><IconLock size={12} /> {EXTRA[langOf(loc)].inApp}</span>}
      <div className="p-rcard__body">
        <h3>{recipe.name}</h3>
        <div className="p-rcard__meta">
          <span><IconClock size={14} /> {clock(recipe)} {t.recipe.min}</span>
          <span>{ed(loc).money(recipe.price)}</span>
        </div>
        <span className="p-rcard__tag">
          <IconTag size={13} /> {t.labels.vibes[recipe.vibe as keyof typeof t.labels.vibes] ?? recipe.vibe}
        </span>
      </div>
    </>
  )
  return (
    <li className={`p-rcard ${open ? "" : "p-rcard--app"}`}>
      {open ? <Link href={url.recipe(loc, recipe.id)}>{inner}</Link> : <a href={appStore(loc, `${loc}-card`)} target="_blank" rel="noopener nofollow">{inner}</a>}
    </li>
  )
}

/** "+531 more recipes in the app": the door to the rest of the book. */
export function MoreInApp({ loc, ct, n }: { loc: Loc; ct: string; n: number }) {
  if (n <= 0) return null
  const x = EXTRA[langOf(loc)]
  return (
    <aside className="pp-more">
      <img src="/images/pick/art/cart-food.webp" alt="" width={120} height={120} loading="lazy" />
      <div>
        <strong>{fill(x.moreInApp, { n })}</strong>
        <CtaBlock loc={loc} ct={ct} />
      </div>
    </aside>
  )
}

export function RecipeGrid({ loc, recipes, priorityCount = 4, wide = false }: { loc: Loc; recipes: Recipe[]; priorityCount?: number; wide?: boolean }) {
  return (
    <ul className={`p-rgrid ${wide ? "p-rgrid--wide" : ""}`}>
      {recipes.map((r, i) => (
        <RecipeCard key={r.id} loc={loc} recipe={r} priority={i < priorityCount} />
      ))}
    </ul>
  )
}

/** Three dishes piled next to a page title, with an optional number on a sticker. */
export function HeadPhotos({ ids, sticker }: { ids: string[]; sticker?: { value: string; label: string } }) {
  return (
    <div className="hp" aria-hidden="true">
      <span className="ph-blob" />
      {ids.slice(0, 3).map((id, i) => (
        <img key={id} className={`hp__img hp__img--${i}`} src={dishImg(id, 320)} alt="" width={320} height={320} />
      ))}
      {sticker && (
        <span className="hp__sticker">
          <strong>{sticker.value}</strong>
          <span>{sticker.label}</span>
        </span>
      )}
    </div>
  )
}

/** Pills linking to hubs, with their sizes: the site's main internal linking. */
export function HubLinks({ loc, hubs, current }: { loc: Loc; hubs: Hub[]; current?: string }) {
  return (
    <ul className="p-collinks">
      {hubs.map((h) => (
        <li key={h.key}>
          <Link
            href={url.idea(loc, h.slug)}
            className={`p-collink ${current === h.key ? "is-current" : ""}`}
            aria-current={current === h.key ? "page" : undefined}
          >
            {h.title}
            <em>{h.list.length}</em>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** The app's own 3D icon for each way of browsing the book. */
const GROUP_ART: Record<string, string> = {
  style: "icon-vibe-healthy",
  diet: "icon-diet-vegetarian",
  time: "icon-vibe-speedy",
  budget: "cart-food",
  meal: "icon-meals-both",
  star: "icon-prot-chicken",
  format: "icon-meals-both",
  cuisine: "icon-vibe-international",
  protein: "icon-prot-chicken",
  freefrom: "icon-al-gluten",
  kitchen: "icon-goal-prep",
}

export function HubGroups({ loc, hubs, current }: { loc: Loc; hubs: Hub[]; current?: string }) {
  const t = T(loc)
  const order = ["style", "diet", "time", "budget", "meal", "star", "format", "cuisine", "protein", "freefrom", "kitchen"] as const
  return (
    <div className="p-collgroups">
      {order.map((g) => {
        const items = hubs.filter((h) => h.group === g)
        if (!items.length) return null
        return (
          <div key={g} className="p-collgroup">
            <h2 className="p-collgroup__title">
              <img src={`/images/pick/art/${GROUP_ART[g]}.webp`} alt="" width={40} height={40} loading="lazy" aria-hidden="true" />
              {t.ideas.groups[g]}
            </h2>
            <HubLinks loc={loc} hubs={items} current={current} />
          </div>
        )
      })}
    </div>
  )
}

export function StatStrip({ items }: { items: { value: string; label: string }[] }) {
  return (
    <ul className="p-stats">
      {items.map((s) => (
        <li key={s.label}>
          <strong>{s.value}</strong>
          <span>{s.label}</span>
        </li>
      ))}
    </ul>
  )
}

/** The in-content pitch: what the app does with the thing you are looking at. */
export function AppCallout({ loc, ct, title, body }: { loc: Loc; ct: string; title: string; body: string }) {
  return (
    <aside className="pp-app">
      <img className="pp-app__art" src="/images/pick/art/trolley-5.webp" alt="" width={196} height={200} loading="lazy" />
      <div className="pp-app__body">
        <h2>{title}</h2>
        <p>{body}</p>
        <CtaBlock loc={loc} ct={ct} />
      </div>
    </aside>
  )
}

export function CtaBanner({ loc, ct, dishes }: { loc: Loc; ct: string; dishes: string[] }) {
  const t = T(loc)
  return (
    <section className="p-section p-section--tight">
      <div className="p-wrap">
        <div className="p-cta">
          <div className="p-cta__photos" aria-hidden="true">
            {dishes.slice(0, 3).map((id) => (
              <img key={id} src={dishImg(id, 320)} alt="" width={72} height={72} loading="lazy" />
            ))}
          </div>
          <h2 className="p-h2">{t.cta.bannerTitle}</h2>
          <p className="p-lead p-cta__lead">{t.cta.bannerBody}</p>
          <AppStoreButton loc={loc} ct={`${ct}-banner`} className="p-btn p-btn--primary p-btn--lime" label={t.cta.primary} />
          <p className="pp-cta__under pp-cta__under--light">{fill(t.cta.under, { yearly: ed(loc).yearly })}</p>
        </div>
      </div>
    </section>
  )
}

/** The supermarket grid: each chain links to its own sample week. */
export function StoreWall({ loc, stores, current }: { loc: Loc; stores: { slug: string; name: string; logo: string }[]; current?: string }) {
  const t = T(loc)
  return (
    <>
      <ul className="p-stores">
        {stores.map((s) => (
          <li key={s.slug}>
            <Link href={url.plan(loc, s.slug)} className={`p-store ${current === s.slug ? "is-current" : ""}`}>
              <img src={storeLogo(s.logo)} alt="" width={44} height={44} loading="lazy" aria-hidden="true" />
              <span>{s.name}</span>
              <IconArrow size={16} />
            </Link>
          </li>
        ))}
      </ul>
      <p className="p-fineprint">{fill(t.home.storesNote, { country: ed(loc).country })}</p>
    </>
  )
}

/** Minimal chrome for the legal documents (English and Spanish only). */
export function LegalChrome({ children, lang = "en" }: { children: React.ReactNode; lang?: "en" | "es" }) {
  const loc: Loc = lang === "es" ? "es" : "us"
  return (
    <>
      <PickNav loc={loc} ct="legal" />
      <main>{children}</main>
      <PickFooter loc={loc} />
    </>
  )
}

export function LegalHeader({ crumb, eyebrow, title, lang = "en" }: { crumb: string; eyebrow: string; title: string; lang?: "en" | "es" }) {
  const loc: Loc = lang === "es" ? "es" : "us"
  return <PageHead crumbs={[{ name: "Pick", path: url.home(loc) }, { name: crumb, path: "" }]} eyebrow={eyebrow} title={title} />
}
