// Titles for the recipe-book fields that are words, not flags: the kind of
// dish ("format"), the cuisine and the star ingredient. Each edition's book
// uses its own vocabulary, so each edition has its own file, written by a
// native copywriter pass (lib/pick/i18n/tax/<edition>.json).
//
// A value without an entry simply gets no hub page.

import type { Loc } from "../site"
import us from "./tax/us.json"
import uk from "./tax/uk.json"
import au from "./tax/au.json"
import es from "./tax/es.json"
import de from "./tax/de.json"
import it from "./tax/it.json"
import nl from "./tax/nl.json"
import be from "./tax/be.json"
import beFr from "./tax/be-fr.json"

export type TaxEntry = { slug: string; title: string; lead: string }
export type Tax = Partial<Record<"format" | "cuisine" | "star", Record<string, TaxEntry>>>

export const TAXONOMY: Record<Loc, Tax> = { us, uk, au, es, de, it, nl, be, "be-fr": beFr }
