import type { MetadataRoute } from "next"
import { RLANGS, RDOCS, RONDI, rabs, ralternates, rpath, type RPage } from "@/lib/rondi-content"

const BASE = "https://www.trempido.com"

type Row = {
  path: string
  priority: number
  freq: MetadataRoute.Sitemap[number]["changeFrequency"]
  updated?: string
}

const routes: Row[] = [
  { path: "/", priority: 0.8, freq: "monthly" },
  // Kari lives on https://karicoach.app (own sitemap there)
  { path: "/umi", priority: 0.5, freq: "monthly" },
  { path: "/umi/privacy", priority: 0.2, freq: "yearly" },
  { path: "/umi/terms", priority: 0.2, freq: "yearly" },
  // Pick lives on https://pickplanner.com (own sitemap there)
]

/** Rondi (formerly Volante): landing + 4 legal pages × 5 languages, each with full hreflang. */
const RONDI_UPDATED = new Date(RONDI.updated)
function rondiRoutes(): MetadataRoute.Sitemap {
  const pages: RPage[] = ["home", ...RDOCS]
  return pages.flatMap((page) =>
    RLANGS.map((lang) => ({
      url: rabs(rpath(lang, page)),
      lastModified: RONDI_UPDATED,
      changeFrequency: page === "home" ? ("monthly" as const) : ("yearly" as const),
      priority: page === "home" ? 0.9 : page === "support" ? 0.3 : 0.2,
      alternates: { languages: ralternates(page) },
    })),
  )
}

export default function sitemap(): MetadataRoute.Sitemap {
  const defaultModified = new Date("2026-07-11")
  const rows: MetadataRoute.Sitemap = routes.map((r) => ({
    url: `${BASE}${r.path}`,
    lastModified: r.updated ? new Date(r.updated) : defaultModified,
    changeFrequency: r.freq,
    priority: r.priority,
  }))
  return [...rows, ...rondiRoutes()]
}
