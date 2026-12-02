// What the legal documents (written when Pick lived under trempido.com/pick)
// import: company facts, the two contract-language prices and the legal URLs.
import { EDITIONS, SITE, abs, url } from "./site"

export { abs }
export const PICK = { name: SITE.name, supportEmail: SITE.supportEmail, company: SITE.company, origin: SITE.origin }

const weeklyOf = (yearly: string, fmt: (n: number) => string) =>
  fmt(Math.round((Number(yearly.replace(/[^0-9.,]/g, "").replace(",", ".")) / 52) * 100) / 100)

export const PRICING = {
  en: { trialDays: 3, yearly: EDITIONS.us.yearly, yearlyWeekly: weeklyOf(EDITIONS.us.yearly, EDITIONS.us.money), weekly: EDITIONS.us.weekly },
  es: { trialDays: 3, yearly: EDITIONS.es.yearly, yearlyWeekly: weeklyOf(EDITIONS.es.yearly, EDITIONS.es.money), weekly: EDITIONS.es.weekly },
}

type L = "en" | "es"
const loc = (l: L) => (l === "es" ? "es" : "us") as "es" | "us"
export const paths = {
  home: (l: L) => url.home(loc(l)),
  privacy: (l: L) => url.legal(loc(l), "privacy"),
  terms: (l: L) => url.legal(loc(l), "terms"),
  legal: (l: L) => url.legal(loc(l), "legal"),
  support: "/support",
}
