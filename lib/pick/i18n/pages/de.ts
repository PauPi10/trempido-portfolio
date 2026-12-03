// Deutsche Texte der Zusatzseiten (Vertrag: ./types.ts): die Budget-Leiter der
// Wochenpläne mit ihrer Übersicht, die Texte der Supermarkt-Seiten, die
// datierte Woche, der Kassenbon als Hauptzahl und die drei Faktenseiten
// (Preise, Kostenmethode, was Pick ist). Deutsch bedient nur die Ausgabe /de.
//
// Beträge, Währungen, Stückzahlen, Abo-Preise und der Ländername kommen als
// {Platzhalter} oder Argumente aus den Daten der Ausgabe, nie aus dem Text.
// Slugs dürfen sich nach dem Livegang nicht mehr ändern.
//
// Zwei Dinge sind mit Absicht anders als in en.ts, weil der Code die Werte
// kleinschreibt und das im Deutschen falsch wäre ("obst & Gemüse", "salz"):
// `store.introList` nennt die Abteilung nicht ({aisle}) und
// `cost.staplesBody` zählt die Grundzutaten selbst auf statt über {names}.
//
// Keine Rezeptdaten hier: der Footer importiert dieses Modul.

import type { BudgetShape, BudgetText, BudgetVars, PagesContent } from "./types"

const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]

/** "30. November bis 6. Dezember 2026": Montag bis Sonntag der Woche, in der `d` liegt. */
function weekRange(d = new Date()) {
  const mon = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  mon.setUTCDate(mon.getUTCDate() - ((mon.getUTCDay() + 6) % 7))
  const sun = new Date(mon)
  sun.setUTCDate(mon.getUTCDate() + 6)
  const m1 = MONTHS[mon.getUTCMonth()], m2 = MONTHS[sun.getUTCMonth()]
  const y1 = mon.getUTCFullYear(), y2 = sun.getUTCFullYear()
  const from = y1 !== y2 ? `${mon.getUTCDate()}. ${m1} ${y1}` : m1 !== m2 ? `${mon.getUTCDate()}. ${m1}` : `${mon.getUTCDate()}.`
  return `${from} bis ${sun.getUTCDate()}. ${m2} ${y2}`
}

/** "2026-11" → "November 2026" */
const month = (ym: string) => {
  const [y, m] = ym.split("-").map(Number)
  return `${MONTHS[m - 1]} ${y}`
}

/**
 * "a, b und c". Viele deutsche Gerichte tragen selbst ein Komma oder ein
 * "und" im Namen ("Abendbrotplatte mit Käse, Schinken und Rohkost"): dann
 * trennt ein Semikolon und das letzte Glied hängt mit "sowie" an, damit die
 * Aufzählung lesbar bleibt.
 */
const list = (items: string[], or = false) => {
  if (items.length < 2) return items.join("")
  const compound = items.some((i) => i.includes(",") || i.includes(" und "))
  const last = or ? "oder" : compound ? "sowie" : "und"
  return `${items.slice(0, -1).join(compound ? "; " : ", ")} ${last} ${items[items.length - 1]}`
}

/** 1.5 → "1,5" */
const num = (n: number) => String(n).replace(".", ",")

// ── die Budget-Leiter ───────────────────────────────────────────────────────
// Ein Textsatz je Art von Woche (nur Abendessen oder Mittag- und Abendessen,
// 5 oder 7 Tage); Haushalt und Betrag werden eingesetzt.

const WORDS: Record<number, string> = { 1: "eins", 2: "zwei", 3: "drei", 4: "vier", 5: "fünf", 6: "sechs", 7: "sieben", 10: "zehn", 14: "vierzehn" }
const word = (n: number) => WORDS[n] ?? String(n)
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const persons = (n: number) => (n === 1 ? "1 Person" : `${n} Personen`)
/** "eine Person", "zwei Personen", "eine vierköpfige Familie", "6 Personen" */
const who = (n: number) => (n === 1 ? "eine Person" : n === 2 ? "zwei Personen" : n === 4 ? "eine vierköpfige Familie" : `${n} Personen`)

function budgetSlug(p: BudgetShape) {
  const kind = p.both ? (p.nights === 7 ? "7-tage" : "mittag-und-abendessen") : p.nights === 7 ? "7-abendessen" : "guenstig"
  const tail = p.people === 1 ? "-1-person" : p.people === 2 ? "" : p.people === 4 ? "-familie" : `-${p.people}-personen`
  return `${kind}-${p.budget}-euro${tail}`
}

function budgetText(p: BudgetShape, v: BudgetVars): BudgetText {
  const family = p.people >= 4
  if (!p.both && p.nights === 5) {
    if (p.people === 1) {
      return {
        title: `Wochenplan für 1 Person unter ${v.amount}: günstig kochen`,
        h1: `günstiger Wochenplan für 1 Person unter ${v.amount}`,
        lead: `Fünf Abendessen für eine Person, bei denen der geschätzte Kassenbon unter ${v.amount} bleibt. Für einen allein zu kochen ist pro Portion teurer, weil Packungen für mehrere gedacht sind. Diese Woche ist so gewählt, dass möglichst wenig davon übrig bleibt.`,
        short: "5 Abendessen für 1 Person",
      }
    }
    return {
      title: family ? `Familien-Wochenplan günstig: 5 Abendessen für ${p.people} unter ${v.amount}` : `Wochenplan günstig für ${p.people}: 5 Abendessen unter ${v.amount}`,
      h1: `günstiger Wochenplan für ${persons(p.people)} unter ${v.amount}`,
      lead: `Fünf Abendessen für ${who(p.people)} mit ${v.amount} Budget. Das sind ${v.servings} Portionen, im Schnitt darf also keine mehr als ${v.perServing} kosten.`,
      short: `5 Abendessen für ${persons(p.people)}`,
    }
  }
  if (!p.both) {
    return {
      title: family ? `Essensplan für die Familie: ${p.nights} Abendessen für ${p.people} unter ${v.amount}` : `Essensplan Woche: ${p.nights} Abendessen für ${p.people} unter ${v.amount}`,
      h1: `${word(p.nights)} Abendessen für ${p.people === 2 ? "zwei" : persons(p.people)} unter ${v.amount}`,
      lead: `Jeden Abend etwas anderes, von Montag bis Sonntag, für ${who(p.people)}. Der geschätzte Einkauf für die ganze Woche bleibt unter ${v.amount}.`,
      short: `${p.nights} Abendessen für ${persons(p.people)}`,
    }
  }
  if (p.nights === 5) {
    return {
      title: `Mittag- und Abendessen für ${p.people === 1 ? "1 Person" : p.people} unter ${v.amount} pro Woche`,
      h1: `Mittag- und Abendessen für ${p.people === 2 ? "zwei" : persons(p.people)} unter ${v.amount}`,
      lead: `Montag bis Freitag, mittags und abends, für ${who(p.people)}: ${word(v.dishes)} Gerichte, eine einzige Einkaufsliste und ein geschätzter Kassenbon unter ${v.amount}.`,
      short: `Mittag- und Abendessen, 5 Tage, ${persons(p.people)}`,
    }
  }
  return {
    title: family ? `${p.nights}-Tage-Essensplan für die Familie: ${persons(p.people)} unter ${v.amount}` : `Essensplan für ${p.nights} Tage: Mittag und Abend für ${p.people} unter ${v.amount}`,
    h1: `${p.nights}-Tage-Essensplan für ${p.people === 2 ? "zwei" : persons(p.people)} unter ${v.amount}`,
    lead: `Die ganze Woche, mittags und abends, für ${who(p.people)}. ${cap(word(v.dishes))} Gerichte, ${v.servings} Portionen, eine einzige Einkaufsliste und ein geschätzter Kassenbon, der unter ${v.amount} bleibt.`,
    short: `Mittag- und Abendessen, ${p.nights} Tage, ${persons(p.people)}`,
  }
}

// ── Supermarkt-Seiten ───────────────────────────────────────────────────────
// Ein Einstiegssatz je Kette, immer über die Person, die dort einkauft, nie
// über die Kette: hier steht keine Tatsachenbehauptung über einen Supermarkt.

const STORE_OPENING: Record<string, string> = {
  rewe: "Wenn du deinen Wocheneinkauf bei REWE machst, stehen hier die Abendessen fest, bevor du den Einkaufswagen holst.",
  edeka: "Ein Wochenplan für alle, die bei EDEKA einkaufen und nicht erst vor dem Regal überlegen wollen, was es abends gibt.",
  lidl: "Fünf Abendessen für zwei, gedacht für alle, die bei Lidl einkaufen und die Woche mit einem einzigen Einkauf erledigen wollen.",
  "aldi-sud": "Für alle, die bei ALDI Süd einkaufen: die Abendessen von Montag bis Freitag sind ausgesucht, und die Liste arbeitest du in einem Rutsch ab.",
  kaufland: "Ein Plan für den großen Wocheneinkauf bei Kaufland: fünf Abendessen für zwei, die Mengen schon zusammengerechnet.",
  penny: "Wenn PENNY dein Laden um die Ecke ist, nimmt dir dieser Plan die zwei lästigen Dinge ab: entscheiden, was es gibt, und aufschreiben, was fehlt.",
  netto: "Die Abendessen der Woche für alle, die bei Netto einkaufen, mit allem, was du dafür brauchst, auf einer Liste.",
  globus: "Gehst du für den Wocheneinkauf zu Globus? Hier sind fünf Abendessen für zwei und die komplette Liste, damit du nicht dreimal durch den Markt läufst.",
  tegut: "Für alle, die bei tegut einkaufen: die Abendessen von Montag bis Freitag stehen, mit den Mengen für zwei.",
  "aldi-nord": "Ein Wochenplan für den Einkauf bei ALDI Nord: fünf Abendessen, eine Liste, nichts zum Improvisieren.",
  norma: "Wenn du bei NORMA einkaufst, hast du hier fünf Abendessen für zwei und eine Liste, die du Abteilung für Abteilung abhakst.",
  marktkauf: "Die Abendessen der Woche für alle, die bei Marktkauf einkaufen: fünf Gerichte für zwei und alles, was auf den Zettel muss.",
  hit: "Für alle, die ihren Einkauf bei HIT machen: ein Plan mit fünf Abendessen, die Einkaufsliste ist schon geschrieben, die Kosten sind geschätzt.",
  combi: "Machst du deinen Wocheneinkauf bei Combi? Dann sind hier fünf Abendessen für zwei und eine kurze Liste, damit nichts vergessen wird.",
  "denns-biomarkt": "Ein Plan für alle, die bei Denns BioMarkt einkaufen: die Abendessen von Montag bis Freitag sind geklärt, die Liste ist nach Abteilungen sortiert.",
}

// ── der Vertrag ─────────────────────────────────────────────────────────────

export const de: PagesContent = {
  format: {
    weekRange,
    month,
    date: (iso) => {
      const [y, m, d] = iso.split("-").map(Number)
      return `${d}. ${month(`${y}-${m}`)}`
    },
    list,
    // Substantive bleiben groß: Gerichte und Zutaten stehen im Satz wie im Rezeptbuch.
    dish: (name) => name,
    ingredient: (name) => name,
    pack: (pack, unit) => {
      if (unit === "g" && pack >= 1000) return `${num(pack / 1000)} kg`
      if (unit === "ml" && pack >= 1000) return `${num(pack / 1000)} l`
      if (unit === "Stück") return `${pack} Stück`
      if (unit === "Zehe") return pack === 1 ? "1 Zehe" : `${pack} Zehen`
      return `${num(pack)} ${unit}`
    },
  },

  plan: {
    weekOf: "Woche vom {range}",
    weekLead: "Wochenplan fürs Essen vom {range}: fünf Abendessen für zwei, mit geschätzten Kosten und der kompletten Einkaufsliste.",
    ticketHead: "Geschätzter Kassenbon",
    servingsLabel: "Nur was auf dem Teller landet, nach Portionen:",
    ticketRest: "Grundzutaten extra ({staples}).",
    how: "So berechnen wir die Kosten",
    scaleTitle: "Dieselbe Woche für andere Haushalte",
    scaleTicket: "geschätzter Kassenbon",
    scaleServings: "{price} nach Portionen",
    scaleNote:
      "Die große Zahl ist der geschätzte Kassenbon. Er rechnet mit ganzen Packungen, deshalb zahlt eine Person nicht die Hälfte von zweien. Darunter steht, was allein das verbrauchte Essen kostet, nach Portionen gerechnet.",
    factLinks: "Mehr über Pick",
  },

  budget: {
    hubSlug: "guenstig",
    slug: budgetSlug,
    text: budgetText,
    shortFixed: "{nights} Abendessen für {people} Personen",
    page: {
      faqTill: "Zahle ich an der Kasse wirklich {budget}?",
      faqTillA:
        "Das ist eine Schätzung, kein garantierter Preis. Diese Woche kosten die Portionen dieses Plans zusammen {total}, und der Kassenbon mit ganzen Packungen kommt auf {ticket}. Beides liegt unter {budget}. Die Grundzutaten, die der Plan braucht (Öl, Salz, Gewürze), sind darin nicht enthalten: Müsstest du sie alle neu kaufen, kämen {staples} dazu. Was du am Ende zahlst, hängt von deinem Markt und von der Woche ab.",
      faqOne: "Warum ist Kochen für eine Person pro Portion teurer?",
      faqOneA:
        "Wegen der Packungsgrößen. Das Rezept braucht eine Handvoll Reis, im Regal steht das Kilo. Diese Woche kosten die Portionen dieses Plans {total}, der Kassenbon steigt aber auf {ticket}, weil du ganze Packungen kaufst. Was übrig bleibt (Wert: {leftover}), steht für die nächste Woche in deinem Vorratsschrank.",
      faqFamily: "Sind das Portionen für Erwachsene?",
      faqFamilyA:
        "Ja. Die Mengen sind für {people} Erwachsenenportionen pro Gericht gerechnet. In der App stellst du ein, für wie viele du kochst und wie viel ihr esst. Mengen und Kosten werden dann neu berechnet.",
      faqLunch: "Stehen Mittag- und Abendessen auf derselben Einkaufsliste?",
      faqLunchA:
        "Ja. Die {n} Gerichte der Woche stehen auf einer einzigen Liste, die Mengen sind zusammengerechnet. Brauchen zwei Gerichte Zwiebeln, stehen Zwiebeln einmal drauf, mit der Gesamtmenge.",
    },
    hub: {
      title: "Wochenplan Essen günstig: {n} Essenspläne nach Budget",
      description:
        "Fertige günstige Wochenpläne von {min} bis {max}, für {households} Personen. Jeder mit Gerichten, Einkaufsliste und dem geschätzten Kassenbon dieser Woche.",
      h1: "günstige Wochenpläne fürs Essen",
      lead: "{n} günstige Essenspläne zum Nachkochen, von {min} bis {max} pro Woche, für {households} Personen. Zu jedem gibt es die Gerichte, die Einkaufsliste und eine Schätzung, was der Einkauf kostet.",
      tableTitle: "Alle günstigen Wochenpläne dieser Woche",
      cols: { menu: "Plan", what: "Was drin ist", cap: "Budget", servings: "Kosten nach Portionen", ticket: "Geschätzter Kassenbon", per: "Pro Portion" },
      tableNote:
        "Zahlen für die Woche vom {range}, gerechnet mit typischen Supermarktpreisen in {country}. Es sind nicht die Preise einer bestimmten Kette. Die Pläne wechseln jeden Montag, und ein Plan erscheint nur, wenn er in sein Budget passt.",
      readTitle: "So liest du die beiden Zahlen",
      read: [
        "Die Kosten nach Portionen sind das, was das Essen auf dem Teller wert ist: der Reis, den das Rezept braucht, nicht die ganze Packung.",
        "Der geschätzte Kassenbon ist das, was der Einkauf kostet: die Mengen der ganzen Woche, zusammengerechnet und auf ganze Packungen aufgerundet. Grundzutaten (Öl, Salz, Gewürze) bleiben draußen, weil die niemand jede Woche neu kauft.",
        "Bei diesen Plänen gilt das Budget für beide Zahlen. Ein Plan steht nur dann hier, wenn in dieser Woche sowohl die Portionen als auch der Kassenbon darunter bleiben.",
      ],
      pickTitle: "Welcher Plan passt zu dir?",
      pick: [
        "Du willst nur die Abendessen von Montag bis Freitag geklärt haben? Dann nimm einen Plan mit 5 Abendessen. Die haben das kleinste Budget.",
        "Du kochst mittags und abends? Dann schau dir die Pläne mit Mittag- und Abendessen an: Alle Gerichte der Woche stehen auf einer einzigen Einkaufsliste.",
        "Du wohnst allein? Dann achte auf den Kassenbon und nicht auf die Portionen. Bei einer Person liegen die beiden Zahlen am weitesten auseinander.",
      ],
      faq: [
        {
          q: "Welcher Wochenplan ist diese Woche am günstigsten?",
          a: "Den niedrigsten Kassenbon hat diese Woche „{cheapName}“: geschätzt {cheapTicket} mit ganzen Packungen. Pro Portion am günstigsten ist „{perName}“, mit {perPrice} im Schnitt.",
        },
        {
          q: "Funktionieren die Pläne auch, wenn ich woanders einkaufe?",
          a: "Ja. Die Rezepte kommen mit ganz normalen Produkten aus, und die Liste ist nach Abteilungen sortiert, sie passt also in jeden Markt. Was sich ändert, ist der Preis: Die Zahlen hier sind Schätzungen mit typischen Preisen in {country}, nicht die Preise einer Kette.",
        },
        {
          q: "Gibt es einen Plan für ein anderes Budget oder einen anderen Haushalt?",
          a: "Auf der Website sind die Pläne fest. In der Pick-App gibst du dein Wochenbudget ein, für wie viele du kochst, deine Ernährung und deine Allergien, und die App baut die Woche darum herum. Die App kostet Geld: {yearly} im Jahr mit 3 Tagen kostenloser Probezeit für neue Abonnenten oder {weekly} pro Woche ohne Probezeit.",
        },
      ],
    },
  },

  store: {
    opening: (s) => STORE_OPENING[s.slug] ?? `Ein Wochenplan für alle, die bei ${s.name} einkaufen: fünf Abendessen für zwei und eine Liste für alles.`,
    introMenu: "Diese Woche gibt es: {dishes}.",
    introList:
      "Auf der Liste stehen {lines} Produkte, die Grundzutaten aus dem Vorrat nicht mitgezählt. Der geschätzte Kassenbon für {people} liegt bei {ticket}, gerechnet mit typischen Preisen in {country} und nicht mit den Preisen von {store}.",
    faqPrices: "Sind das die Preise von {store}?",
    faqPricesA:
      "Nein. Es sind Schätzungen aus einer Tabelle typischer Supermarktpreise in {country}, und die ist für alle Ketten dieselbe. Pick ruft keine Preise von {store} ab und steht in keiner Verbindung zu {store}. Der Kassenbon dieser Woche ({ticket} für {people}) ist ein Richtwert, nicht der Betrag, der an der Kasse steht.",
    faqShop: "Bekomme ich alles für diesen Plan bei {store}?",
    faqShopA:
      "Sehr wahrscheinlich ja. Der Plan kommt mit ganz normalen Produkten aus, zum Beispiel {ingredients}, und die Liste ist nach Abteilungen sortiert, sie passt also zu jedem Markt. Wir prüfen aber das Sortiment keiner Kette. Es kann sein, dass es ein Produkt nur in einer anderen Größe gibt oder dass du es durch etwas Ähnliches ersetzen musst.",
    faqPeople: "Was kostet dieser Wochenplan für 1, 2 oder 4 Personen?",
    faqPeopleA:
      "Mit den Gerichten dieser Woche liegt der geschätzte Kassenbon bei {t1} für eine Person, {t2} für zwei und {t4} für vier. Er verdoppelt sich nicht einfach, weil du ganze Packungen kaufst. Nach Portionen gerechnet, also nur für das Essen, das wirklich verbraucht wird, sind es {s1}, {s2} und {s4}.",
  },

  facts: {
    slugs: { pricing: "preise", cost: "so-berechnen-wir-die-kosten", about: "was-ist-pick" },
    nav: { about: "Was ist Pick?", pricing: "Preise", cost: "So berechnen wir die Kosten" },
    ct: { pricing: "preise", cost: "kosten", about: "was-ist" },
    moreTitle: "Weiterlesen",

    pricing: {
      title: "Was kostet Pick? {yearly} im Jahr oder {weekly} pro Woche",
      description:
        "Pick kostet {yearly} im Jahr mit 3 Tagen kostenloser Probezeit für neue Abonnenten oder {weekly} pro Woche ohne Probezeit. Was drin ist und wie du kündigst.",
      eyebrow: "Preise in {country}",
      h1: "was kostet Pick?",
      lead: "Pick ist eine kostenpflichtige App fürs iPhone. In {country} kostet sie {yearly} im Jahr, mit 3 Tagen kostenloser Probezeit, wenn es dein erstes Abo ist, oder {weekly} pro Woche ohne Probezeit. Eine Gratisversion gibt es nicht.",
      updated: "Preise laut App Store am {date}. Zeigt dir der App Store einen anderen Preis, gilt der Preis im App Store.",
      plansTitle: "Die zwei Abos",
      cols: { plan: "Abo", price: "Preis", trial: "Kostenlose Probezeit", equals: "Das entspricht" },
      yearly: { name: "Jahresabo", price: "{yearly} im Jahr", trial: "3 Tage, nur für neue Abonnenten", equals: "Rund {perWeek} pro Woche" },
      weekly: { name: "Wochenabo", price: "{weekly} pro Woche", trial: "Keine", equals: "{perYear}, wenn du es 52 Wochen behältst" },
      plansNote: "Beide Abos schalten dasselbe frei. Sie unterscheiden sich nur im Abrechnungszeitraum und in der Probezeit. Ein Monatsabo oder einen Einmalkauf gibt es nicht.",
      blocks: [
        {
          h2: "So läuft die Probezeit von 3 Tagen",
          ol: [
            "Heute: Du startest die Probezeit im Jahresabo. Deine Woche ist geplant, deine Einkaufsliste steht und das ganze Rezeptbuch ist offen.",
            "Tag 2: Wenn du Mitteilungen erlaubt hast, erinnert dich Pick daran, dass die Probezeit bald endet.",
            "Tag 3: Das Abo beginnt und Apple bucht {yearly} ab. Kündigst du rechtzeitig vorher, zahlst du nichts.",
          ],
          p: [
            "Die Probezeit gibt es für alle, die Pick zum ersten Mal abonnieren. Damit daraus kein Abo wird, musst du spätestens 24 Stunden vor ihrem Ende kündigen. Das Wochenabo hat keine Probezeit: Es wird beim Abschluss berechnet.",
          ],
        },
        {
          h2: "Bezahlen und kündigen",
          p: [
            "Das Abo wird von Apple abgerechnet und verwaltet. Der Betrag wird über deinen Apple-Account abgebucht, und das Abo verlängert sich am Ende jedes Zeitraums von selbst, bis du kündigst.",
            "So kündigst du: Einstellungen auf dem iPhone, dein Name, Abonnements, Pick, Abo kündigen. Mach das mindestens 24 Stunden vor der nächsten Verlängerung in den Einstellungen deines Apple-Accounts. Die App zu löschen kündigt das Abo nicht. Nach der Kündigung kannst du Pick weiter nutzen, bis der bezahlte Zeitraum abgelaufen ist.",
            "Auch Erstattungen laufen über Apple, unter reportaproblem.apple.com. Pick selbst kann eine Abbuchung aus dem App Store nicht erstatten.",
          ],
        },
        {
          h2: "Was du bekommst",
          ul: [
            "Den Wochenplan: Mittagessen oder Mittag- und Abendessen, für die Tage, an denen du kochst.",
            "Einen Plan, der zu deinem Wochenbudget passt, zu der Zahl der Personen in deinem Haushalt und zu eurem Hunger.",
            "Filter für deine Ernährung (vegetarisch, vegan, pescetarisch) und für acht Allergene. Der Allergenfilter ist eine Orientierung: Lies immer das Etikett.",
            "Das ganze Rezeptbuch für {country}: {n} Rezepte mit jedem Schritt, der Zeit, den geschätzten Kosten und den Nährwerten pro Portion.",
            "Jedes Gericht mit einem Tipp tauschen, Lieblingsgerichte festpinnen und markieren, was nichts für dich ist.",
            "Eine einzige Einkaufsliste: Mengen zusammengerechnet, ganze Packungen, nach Abteilung sortiert, mit geschätzten Kosten.",
            "Kein Konto, keine Anmeldung. Plan und Rezepte funktionieren auch offline.",
          ],
        },
        {
          h2: "Was du nicht bekommst",
          ul: [
            "Es gibt keine Gratisversion. Ohne Probezeit oder aktives Abo lässt sich die App nicht nutzen.",
            "Pick gibt es nur fürs iPhone, ab iOS 17. Eine Android-Version gibt es nicht.",
            "Pick bestellt nichts beim Supermarkt und schickt die Liste an keinen Online-Shop.",
            "Pick rechnet nicht mit den Preisen einer bestimmten Kette: Die Kosten sind Schätzungen.",
            "Es gibt keinen Kochmodus mit Timern, keinen Kühlschrank-Scan und keinen Import eigener Rezepte.",
            "Das Abo lässt sich nicht über die Familienfreigabe von Apple teilen.",
          ],
        },
      ],
      faqTitle: "Fragen zum Preis",
      faq: [
        { q: "Ist Pick kostenlos?", a: "Nein. Pick ist ein Abo: {yearly} im Jahr mit 3 Tagen kostenloser Probezeit für neue Abonnenten oder {weekly} pro Woche ohne Probezeit. Eine Gratisversion gibt es nicht." },
        { q: "Kostet der Download der App etwas?", a: "Nein. Pick aus dem App Store zu laden kostet nichts. Um die App zu nutzen, musst du aber die kostenlose Probezeit von 3 Tagen im Jahresabo starten oder ein Abo abschließen." },
        { q: "Was kostet Pick im Monat?", a: "Ein Monatsabo gibt es nicht. Das Jahresabo kostet {yearly}, das sind umgerechnet rund {perMonth} im Monat. Das andere Abo läuft wöchentlich: {weekly} jede Woche." },
        { q: "Wie kündige ich die Probezeit oder das Abo?", a: "Auf dem iPhone: Einstellungen, dein Name, Abonnements, Pick, Abo kündigen. Mach das mindestens 24 Stunden, bevor die Probezeit oder der Zeitraum endet, sonst verlängert sich das Abo. Die App zu löschen kündigt es nicht." },
        { q: "Bekomme ich mein Geld zurück?", a: "Erstattungen für Käufe im App Store bearbeitet Apple. Beantragen kannst du sie unter reportaproblem.apple.com." },
        { q: "Kostet Pick in anderen Ländern dasselbe?", a: "Nicht überall. In {country} sind es {yearly} im Jahr und {weekly} pro Woche. In anderen Ländern steht der Preis in der dortigen Währung. Es gilt immer der Preis, den dir der App Store anzeigt." },
        { q: "Welches Abo lohnt sich mehr?", a: "Das hängt davon ab, wie lange du Pick nutzt. Das Jahresabo kostet umgerechnet rund {perWeek} pro Woche und ist das einzige mit Probezeit. Das Wochenabo kostet {weekly} jede Woche und passt, wenn du Pick nur kurz nutzen willst, ohne gleich ein Jahr zu bezahlen." },
      ],
    },

    cost: {
      title: "So berechnet Pick, was dein Wochenplan kostet",
      description:
        "Woher die Kosten in Pick kommen: eine eigene Tabelle typischer Preise in {country}, addierte Mengen und ganze Packungen. Es sind Schätzungen.",
      eyebrow: "Methode",
      h1: "so berechnen wir die Kosten",
      lead: "Jeder Preis, den du in Pick siehst, ist eine Schätzung. Hier steht, woher sie kommt, was drinsteckt, was fehlt und warum dein Kassenbon nicht genau so aussehen wird.",
      updated: "Preistabelle zuletzt überarbeitet: {revised}. Seite aktualisiert am {date}.",
      shortTitle: "Die Kurzfassung",
      short: [
        "Pick nutzt keine Live-Preise irgendeines Supermarkts. Pick rechnet mit einer eigenen, von Hand gepflegten Tabelle typischer Preise in {country}: {products} Produkte, jedes mit der Packung, in der es verkauft wird.",
        "Jedes Rezept hat geschätzte Kosten pro Portion.",
        "Die Einkaufsliste rechnet die Mengen der ganzen Woche zusammen, rundet auf ganze Packungen auf und setzt für jede Packung einen Preis an. Das ist der geschätzte Kassenbon.",
        "Grundzutaten (Öl, Salz, Gewürze) stehen auf der Liste, zählen aber nicht zur Summe.",
        "Welchen Supermarkt du auswählst, ändert keine einzige Zahl.",
        "Die aktuelle Tabelle hat den Stand {revised}. Sie aktualisiert sich nicht von selbst.",
      ],
      twoTitle: "Zwei verschiedene Zahlen: was du isst und was du zahlst",
      two: [
        "Die Kosten pro Portion sind das, was die Mengen einer Portion wert sind. Sie werden Rezept für Rezept geschätzt, wenn das Rezept geschrieben wird. Das Rezeptbuch für {country} hat {n} Rezepte, von {min} bis {max} pro Portion, im Schnitt {avg}.",
        "Der geschätzte Kassenbon ist das, was der Einkauf kostet. Das Rezept braucht eine Handvoll Reis, der Supermarkt verkauft aber die ganze Packung. Der Kassenbon rechnet mit der Packung.",
        "Beide Zahlen werden getrennt berechnet. Sie stimmen nicht überein, und das sollen sie auch nicht. Für eine Person liegt der Kassenbon meist deutlich über den Kosten nach Portionen, weil von jeder Packung viel übrig bleibt. Je mehr Leute mitessen, desto mehr wird von jeder Packung verbraucht und desto näher rücken die beiden Zahlen zusammen.",
      ],
      exampleTitle: "Ein Beispiel mit dem Plan dieser Woche",
      example: "Der Plan für die Woche vom {range} besteht aus {count} Abendessen: {dishes}. Das sind seine beiden Zahlen, je nachdem, für wie viele gekocht wird.",
      exampleCols: { people: "Personen", servings: "Kosten nach Portionen", ticket: "Geschätzter Kassenbon", staples: "Grundzutaten extra", leftover: "Bleibt zu Hause" },
      exampleNote:
        "„Bleibt zu Hause“ ist der Wert dessen, was in den gekauften Packungen übrig bleibt. „Grundzutaten extra“ ist das, was es kosten würde, alle Grundzutaten des Plans neu zu kaufen. Der Plan selbst:",
      stepsTitle: "So entsteht der Kassenbon, Schritt für Schritt",
      steps: [
        "Die Mengen jeder Zutat werden über alle Gerichte der Woche addiert und mit der Personenzahl multipliziert. Brauchen drei Rezepte Knoblauch, steht Knoblauch einmal auf der Liste.",
        "Jede Menge wird in die Einheit umgerechnet, in der das Produkt verkauft wird. Ein Esslöffel Reis zählt zum Beispiel nach Gewicht.",
        "Das Ergebnis wird durch die Packungsgröße geteilt und immer aufgerundet. Eine halbe Dose Kichererbsen verkauft niemand.",
        "Die Zahl der Packungen wird mit dem typischen Preis einer Packung multipliziert.",
        "Produkte, die als Grundzutat markiert sind, werden getrennt addiert und zählen nicht zur Summe.",
      ],
      tableTitle: "So sieht die Preistabelle aus",
      table: "Die Tabelle hat eine Zeile pro Produkt: die Abteilung, ob es eine Grundzutat ist, die Packungsgröße und den typischen Preis dieser Packung. Ein paar Zeilen, genau so, wie sie drinstehen:",
      tableCols: { product: "Produkt", pack: "Packung", price: "Typischer Preis" },
      tableSample: { de: ["Langkornreis", "Eier", "Kartoffeln festkochend", "Hähnchenbrustfilet", "Passierte Tomaten", "Hackfleisch gemischt"] },
      stapleSample: { de: ["Olivenöl", "Salz", "Schwarzer Pfeffer", "Zucker", "Weizenmehl", "Senf", "Gemüsebrühe", "Paprikapulver edelsüß", "Sojasauce", "Honig"] },
      staplesTitle: "Was als Grundzutat zählt",
      staplesBody:
        "{staples} der {products} Produkte sind als Grundzutat markiert: Dinge, die man ab und zu kauft und die wochenlang halten. Dazu gehören Olivenöl, Salz, Pfeffer, Zucker, Mehl, Senf, Gemüsebrühe, Paprikapulver, Sojasauce und Honig. Sie stehen auf der Liste, damit nichts fehlt, aber außerhalb der Summe. Sonst würde jeder Wocheneinkauf um Dinge wachsen, die du gar nicht kaufst.",
      notTitle: "Was diese Schätzung nicht ist",
      not: [
        "Es sind nicht die Preise von {store1}, {store2}, {store3} oder einer anderen Kette. Die Tabelle ist dieselbe, egal welchen Supermarkt du auswählst.",
        "Es ist kein Live-Preis. Die Tabelle weiß nichts von Angeboten, Marken, anderen Packungsgrößen oder Unterschieden zwischen Städten.",
        "Sie weiß nicht, was du schon zu Hause hast. Ist von letzter Woche noch Reis da, fällt dein Kassenbon niedriger aus.",
        "Sie ist kein Sparversprechen. Pick garantiert nicht, dass du einen bestimmten Betrag ausgibst.",
      ],
      errorTitle: "Wie weit die Schätzung danebenliegen kann",
      error: [
        "Wir haben keine eigene Messung der Abweichung, deshalb nennen wir keine Prozentzahl. Die Tabelle soll die Summe in die richtige Größenordnung bringen, nicht den letzten Cent treffen.",
        "Nutz sie, um Pläne miteinander zu vergleichen und um zu wissen, ob eine Woche eher bei {lo} oder eher bei {hi} landet. Was du genau zahlst, sagt dir nur der Kassenbon aus deinem Markt.",
      ],
      webTitle: "Bei den Wochenplänen auf dieser Website",
      web: [
        "Jeder Wochenplan auf der Website zeigt den geschätzten Kassenbon mit ganzen Packungen und darunter die Summe nach Portionen.",
        "Bei den Plänen mit Budget gilt das Budget für beide Zahlen. Passt ein Plan in einer Woche nicht hinein, erscheint er in dieser Woche nicht.",
        "Die Supermarkt-Seiten rechnen mit derselben Tabelle wie alle anderen Seiten. Der Name der Kette ändert keinen Preis.",
      ],
      faqTitle: "Fragen zu den Kosten",
      faq: [
        { q: "Rechnet Pick mit echten Preisen von {store1}, {store2} oder {store3}?", a: "Nein. Pick rechnet mit einer eigenen Tabelle typischer Supermarktpreise in {country}, mit {products} Produkten, zuletzt überarbeitet im {revised}. Pick ruft keine Preise einer Kette ab und steht mit keiner in Verbindung." },
        { q: "Warum stimmt mein Kassenbon nicht mit der Zahl von Pick überein?", a: "Weil es eine Schätzung ist. Die Preise in deinem Markt, Angebote, Marken und Packungsgrößen sind verschieden, und Pick weiß nicht, was du schon zu Hause hast. Die Zahl sagt dir ungefähr, was der Einkauf kostet, nicht den genauen Betrag." },
        { q: "Sind Öl und Salz in den Wochenkosten enthalten?", a: "Nein. Grundzutaten wie Öl, Salz und Gewürze stehen auf der Einkaufsliste, werden aber getrennt addiert. {staples} Produkte sind als Grundzutat markiert." },
        { q: "Warum ist der Kassenbon für eine Person nicht halb so hoch wie für zwei?", a: "Weil du ganze Packungen kaufst. Beim Plan dieser Woche liegt der geschätzte Kassenbon bei {t1} für eine Person und bei {t2} für zwei. Nach Portionen gerechnet verdoppeln sich die Kosten dagegen: {s1} und {s2}." },
        { q: "Wie oft werden die Preise aktualisiert?", a: "Die Tabelle wird von Hand überarbeitet und trägt ein Datum. Die aktuelle Fassung hat den Stand {revised}. Live aktualisiert werden die Preise nicht." },
        { q: "Ändern sich die Kosten, wenn ich in der App einen anderen Supermarkt wähle?", a: "Nein. Der gewählte Supermarkt ändert die Preise nicht. Für alle Ketten gilt dieselbe Tabelle typischer Preise." },
      ],
    },

    about: {
      title: "Was ist Pick? Was die App kann und was nicht",
      description:
        "Pick ist eine iPhone-App, die Mittag- und Abendessen für die Woche nach deinem Budget plant und die Einkaufsliste mit geschätzten Kosten schreibt. Der Steckbrief.",
      eyebrow: "Steckbrief der App",
      h1: "was ist Pick?",
      lead: "Pick ist eine iPhone-App, die dein Mittag- und Abendessen für die Woche nach deinem Budget plant und eine einzige Einkaufsliste mit geschätzten Kosten schreibt. Hier steht der ganze Steckbrief: was die App kann und was nicht.",
      updated: "Steckbrief aktualisiert am {date}.",
      factsTitle: "Das Wichtigste",
      facts: [
        ["Name", "Pick"],
        ["Was es ist", "Ein Essensplaner für die Woche mit Einkaufsliste"],
        ["Plattform", "iPhone, ab iOS 17. Eine Android-Version gibt es nicht"],
        ["Preis in {country}", "{yearly} im Jahr mit 3 Tagen kostenloser Probezeit für neue Abonnenten oder {weekly} pro Woche ohne Probezeit. Eine Gratisversion gibt es nicht"],
        ["Länder", "Deutschland, Spanien, Italien, die Niederlande, Belgien, das Vereinigte Königreich, die USA und Australien"],
        ["Rezepte in {country}", "{n} Rezepte im Rezeptbuch, das für {country} geschrieben wurde, mit den Maßeinheiten von hier"],
        ["Supermärkte", "{stores} Ketten stehen in der App zur Auswahl. Die Auswahl ändert die geschätzten Preise nicht"],
        ["Konto", "Nicht nötig. Es gibt keine Anmeldung, der Plan liegt auf dem iPhone"],
        ["Offline", "Plan und Rezepte funktionieren ohne Internet"],
        ["Unternehmen", "TREMPIDO SL, Barcelona, Spanien"],
        ["Kontakt", "{email}"],
      ],
      blocks: [
        {
          h2: "Was Pick kann",
          ul: [
            "Plant Mittagessen oder Mittag- und Abendessen für die Wochentage, an denen du kochst.",
            "Baut die Woche so, dass sie in das Wochenbudget passt, das du festlegst.",
            "Berücksichtigt, wie viele ihr seid und wie viel ihr esst, deine Ernährung (vegetarisch, vegan oder pescetarisch), acht Allergene, die Proteine, die du magst, und die Geräte in deiner Küche.",
            "Vermeidet dieselbe Hauptzutat zweimal in einer Woche und verteilt die Arten von Gerichten.",
            "Tauscht jedes Gericht mit einem Tipp, pinnt Gerichte fest und merkt sich „nichts für mich“.",
            "Schreibt eine einzige Einkaufsliste: Zutaten zusammengerechnet, ganze Packungen, nach Abteilung sortiert, mit geschätzten Kosten.",
            "Zeigt bei jedem Rezept die Zeit, die geschätzten Kosten und die Nährwerte pro Portion.",
          ],
        },
        {
          h2: "Was Pick nicht kann",
          ul: [
            "Pick bestellt nichts beim Supermarkt und schickt keinen Warenkorb an einen Online-Shop.",
            "Pick rechnet nicht mit den Preisen einer Kette. Die Kosten sind Schätzungen mit typischen Preisen in {country}.",
            "Es gibt keinen Kochmodus mit Timern.",
            "Pick scannt keinen Kühlschrank und importiert keine eigenen Rezepte.",
            "Pick plant keine Reste ein und hat keine gemeinsam geführten Listen.",
            "Es gibt keine Keto- oder Low-Carb-Programme.",
            "Es gibt keine Android-Version, und das Abo lässt sich nicht über die Familienfreigabe teilen.",
            "Es gibt keine Gratisversion.",
          ],
        },
      ],
      compareTitle: "Was es auf der Website gibt und was in der App",
      compareCols: { what: "Was", web: "Auf dieser Website", app: "In der App" },
      compare: [
        ["Wochenpläne", "{plans} fertige Beispielpläne, die jeden Montag wechseln", "Dein eigener Plan, gebaut aus deinem Budget, deiner Ernährung und deinem Haushalt"],
        ["Rezepte", "Eine Kostprobe aus {sample} Rezepten, mit Zutaten und dem ersten Schritt", "Alle {n} Rezepte, mit jedem Schritt"],
        ["Einkaufsliste", "Die Liste des Beispielplans, nach Abteilung", "Die Liste deines Plans, in ganzen Packungen, mit Kosten pro Produkt"],
        ["Gerichte tauschen", "Nein. Die Pläne sind fest", "Ja, mit einem Tipp"],
        ["Geschätzte Kosten", "Ja, für jeden Plan und jedes Rezept", "Ja, für deine Woche, im Vergleich zu deinem Budget"],
        ["Ernährung und Allergien", "Vegetarische, vegane und pescetarische Beispielpläne", "Filter für Ernährung und acht Allergene über das ganze Rezeptbuch"],
        ["Offline", "Nein", "Ja, Plan und Rezepte"],
        ["Preis", "Frei lesbar, ohne Bezahlung und ohne Anmeldung", "Abo: {yearly} im Jahr oder {weekly} pro Woche"],
      ],
      forTitle: "Für wen Pick gemacht ist",
      forYes: [
        "Für alle, die die Woche entschieden haben wollen und denen nicht egal ist, was sie kostet.",
        "Für alle, die selbst einkaufen gehen, in ihrem gewohnten Supermarkt, mit einer Liste nach Abteilungen.",
        "Für alle, die nicht noch ein Konto anlegen wollen.",
      ],
      forNoTitle: "Für wen Pick nichts ist",
      forNo: [
        "Für alle, die Android brauchen.",
        "Für alle, die wollen, dass aus der Liste von selbst eine Online-Bestellung wird.",
        "Für alle, die mit ihren eigenen Rezepten planen wollen.",
      ],
      faqTitle: "Häufige Fragen",
      faq: [
        { q: "Was ist Pick?", a: "Pick ist eine iPhone-App, die Mittag- und Abendessen für die Woche nach deinem Budget, deiner Ernährung und deinem Haushalt plant und eine einzige Einkaufsliste mit geschätzten Kosten schreibt. Herausgeber ist die TREMPIDO SL aus Barcelona." },
        { q: "Ist Pick kostenlos?", a: "Nein. Pick ist ein Abo: {yearly} im Jahr mit 3 Tagen kostenloser Probezeit für neue Abonnenten oder {weekly} pro Woche ohne Probezeit." },
        { q: "Gibt es Pick für Android?", a: "Nein. Pick gibt es nur fürs iPhone, ab iOS 17." },
        { q: "Kauft Pick für mich ein?", a: "Nein. Pick schreibt die Einkaufsliste und schätzt, was sie kostet. Einkaufen gehst du selbst, wo du willst." },
        { q: "Sind die Rezepte für {country} geschrieben?", a: "Das Rezeptbuch für {country} hat {n} Rezepte, die dafür geschrieben wurden, mit den Maßeinheiten und Zutaten von hier. Jedes Land, in dem es Pick gibt, hat sein eigenes Rezeptbuch." },
        { q: "Sind die Fotos der Gerichte echt?", a: "Nein. Die Fotos der Gerichte sind KI-generiert und zeigen, wie das Rezept aussieht." },
      ],
    },
  },

  notFound: {
    title: "Diese Seite gibt es nicht",
    lead: "Vielleicht hat der Link einen Tippfehler, oder das Rezept gibt es nur in der App. Von hier aus kommst du überall hin.",
  },
}
