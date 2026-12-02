// sitemap.xml of pickplanner.com (reached through the host rewrite in
// next.config.mjs). Every URL carries its hreflang alternates.
import { allPaths, alternates, pathOf, resolve } from "@/lib/pick/route"
import { LOCS, SITE, abs, hreflangs } from "@/lib/pick/site"

// The weekly plans rotate every Monday, so the file is rebuilt twice a day
// and the pages that carry a plan report that Monday as their lastmod.
export const revalidate = 43200

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")

/** Monday of the current week (UTC), as YYYY-MM-DD. */
function monday() {
  const d = new Date()
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7))
  return t.toISOString().slice(0, 10)
}

export function GET() {
  const rows: string[] = []
  const week = monday()
  const weekly = week > SITE.updated ? week : SITE.updated
  for (const loc of LOCS) {
    for (const path of allPaths(loc)) {
      const page = resolve(loc, path)
      if (!page) continue
      const langs = Object.entries(hreflangs(alternates(loc, page)))
        .map(([k, v]) => `<xhtml:link rel="alternate" hreflang="${k}" href="${esc(v)}"/>`)
        .join("")
      // Pages whose content is this week's menu changed on Monday; the rest on the last data or copy update.
      const menu = page.type === "plans" || page.type === "plan" || page.type === "store-plan" || page.type === "budget-plan" || page.type === "budget-hub"
      const rotates = page.type === "home" || menu
      const priority =
        page.type === "home" ? "1.0" : menu ? "0.9"
        : page.type === "recipe" ? "0.6" : page.type === "legal" ? "0.2" : "0.8"
      rows.push(
        `<url><loc>${esc(abs(pathOf(loc, path)))}</loc><lastmod>${rotates ? weekly : SITE.updated}</lastmod><priority>${priority}</priority>${langs}</url>`,
      )
    }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${rows.join("\n")}\n</urlset>\n`
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600, s-maxage=43200" },
  })
}
