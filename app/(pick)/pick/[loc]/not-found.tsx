// 404 of pickplanner.com. Recipe URLs without a page (dishes that only live in
// the app) end here, so it has to lead somewhere: the edition's weekly plans,
// its sample recipes and its home, inside the normal nav and footer.
// Next.js adds the noindex itself.

import Link from "next/link"
import { Shell } from "@/components/pick/chrome"
import { NotFoundSwitch } from "@/components/pick/not-found-switch"
import { pagesOf } from "@/lib/pick/i18n/pages"
import { LOCS, langOf, url, type Lang, type Loc } from "@/lib/pick/site"

const TEXT: Record<Lang, { title: string; lead?: string; home: string; plans: string; recipes: string }> = {
  en: { title: "This page doesn't exist", home: "Home", plans: "Meal plans", recipes: "Recipes" },
  es: { title: "Esta página no existe", home: "Inicio", plans: "Menús semanales", recipes: "Recetas" },
  de: { title: "Diese Seite gibt es nicht", home: "Startseite", plans: "Wochenpläne", recipes: "Rezepte" },
  it: { title: "Questa pagina non esiste", home: "Home", plans: "Menu settimanali", recipes: "Ricette" },
  nl: { title: "Deze pagina bestaat niet", home: "Home", plans: "Weekmenu's", recipes: "Recepten" },
  fr: { title: "Cette page n'existe pas", home: "Accueil", plans: "Menus de la semaine", recipes: "Recettes" },
}

function Body({ loc }: { loc: Loc }) {
  // The title and the help line come from the edition's extra copy when its language has it.
  const t = { ...TEXT[langOf(loc)], ...pagesOf(loc)?.notFound }
  return (
    <Shell loc={loc} ct="404">
      <section className="p-section">
        <div className="p-wrap" style={{ textAlign: "center", paddingBlock: "10vh" }}>
          <p className="p-eyebrow">404</p>
          <h1 className="p-display p-display--page">{t.title}</h1>
          {t.lead && <p className="p-lead" style={{ marginInline: "auto", marginTop: 16 }}>{t.lead}</p>}
          <p style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 32 }}>
            <Link href={url.section(loc, "plans")} className="p-btn p-btn--primary">{t.plans}</Link>
            <Link href={url.section(loc, "recipes")} className="p-btn p-btn--ghost">{t.recipes}</Link>
            <Link href={url.home(loc)} className="p-btn p-btn--ghost">{t.home}</Link>
          </p>
        </div>
      </section>
    </Shell>
  )
}

export default function NotFound() {
  const pages = Object.fromEntries(LOCS.map((loc) => [loc, <Body key={loc} loc={loc} />])) as Record<Loc, React.ReactNode>
  return <NotFoundSwitch pages={pages} />
}
