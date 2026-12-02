import type { Lang } from "../site"
import { en, type Dict } from "./en"
import { es } from "./es"
import { de } from "./de"
import { it } from "./it"
import { nl } from "./nl"
import { fr } from "./fr"

const DICTS: Record<Lang, Dict> = { en, es, de, it, nl, fr }
export const dict = (lang: Lang): Dict => DICTS[lang]
export type { Dict }

/** Fill {placeholders}. Unknown ones are left visible on purpose: a broken string should be seen. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m))
}
